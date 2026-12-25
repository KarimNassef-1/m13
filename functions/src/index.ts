import { randomBytes } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

initializeApp();
const db = getFirestore();
const cairoZone = "Africa/Cairo";
const intervalMinutes = 30;

type Service = {
  name: string;
  description: string;
  durationMinutes: number;
  priceEgp: number;
  isPublished: boolean;
};

type Hours = Record<string, { enabled: boolean; open: string; close: string }>;

function assertDate(value: unknown): asserts value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpsError("invalid-argument", "Choose a valid reservation date.");
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new HttpsError("invalid-argument", "Choose a valid reservation date.");
  }
}

function cairoDateAndTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: cairoZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

function weekdayKey(date: string): string {
  const weekday = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  return ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][weekday];
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function fromMinutes(value: number): string {
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function validateService(data: FirebaseFirestore.DocumentData | undefined): Service {
  if (
    !data ||
    data.isPublished !== true ||
    typeof data.name !== "string" ||
    !Number.isInteger(data.durationMinutes) ||
    data.durationMinutes < 15 ||
    typeof data.priceEgp !== "number" ||
    data.priceEgp < 0
  ) {
    throw new HttpsError("failed-precondition", "This service is not available for booking.");
  }
  return data as Service;
}

async function availableSlots(
  date: string,
  service: Service,
  serviceId: string,
  transaction?: FirebaseFirestore.Transaction,
): Promise<string[]> {
  const settingsRef = db.doc("businessSettings/main");
  const settingsSnapshot = transaction
    ? await transaction.get(settingsRef)
    : await settingsRef.get();
  const settings = settingsSnapshot.data();
  const businessHours = settings?.businessHours as Hours | undefined;
  if (!businessHours) return [];

  const hours = businessHours[weekdayKey(date)];
  if (
    hours?.enabled !== true ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hours.open) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hours.close)
  ) {
    return [];
  }
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  if (close <= open) return [];

  const reservationsQuery = db.collection("reservations").where("date", "==", date);
  const reservationsSnapshot = transaction
    ? await transaction.get(reservationsQuery)
    : await reservationsQuery.get();
  const occupied = reservationsSnapshot.docs
    .map((item) => item.data())
    .filter((item) =>
      item.status === "pending" ||
      item.status === "confirmed",
    );
  const configuredBuffer = settings?.bufferMinutes;
  const buffer = typeof configuredBuffer === "number" && Number.isInteger(configuredBuffer)
    ? Math.max(0, Math.min(configuredBuffer, 180))
    : 0;
  const { date: today, time: now } = cairoDateAndTime();

  const slots: string[] = [];
  for (let start = open; start + service.durationMinutes <= close; start += intervalMinutes) {
    const time = fromMinutes(start);
    if (date < today || (date === today && time <= now)) continue;
    const end = start + service.durationMinutes;
    const overlaps = occupied.some((reservation) => {
      if (reservation.serviceId === serviceId && reservation.startTime === time) return true;
      const reservedStart = toMinutes(String(reservation.startTime));
      const reservedEnd = toMinutes(String(reservation.endTime));
      return start < reservedEnd + buffer && end + buffer > reservedStart;
    });
    if (!overlaps) slots.push(time);
  }
  return slots;
}

export const getAvailableSlots = onCall(async (request) => {
  const { serviceId, date } = request.data as { serviceId?: unknown; date?: unknown };
  if (typeof serviceId !== "string" || !/^[A-Za-z0-9_-]{1,150}$/.test(serviceId)) {
    throw new HttpsError("invalid-argument", "Choose a valid service.");
  }
  assertDate(date);
  const serviceSnapshot = await db.doc(`services/${serviceId}`).get();
  const service = validateService(serviceSnapshot.data());
  return { slots: await availableSlots(date, service, serviceId) };
});

export const createReservation = onCall(async (request) => {
  const data = request.data as Record<string, unknown>;
  const serviceId = data.serviceId;
  const date = data.date;
  const startTime = data.startTime;
  const customerName = data.customerName;
  const phone = data.phone;
  const whatsapp = data.whatsapp;
  const email = data.email;
  const notes = data.notes;

  if (typeof serviceId !== "string" || !/^[A-Za-z0-9_-]{1,150}$/.test(serviceId)) {
    throw new HttpsError("invalid-argument", "Choose a valid service.");
  }
  assertDate(date);
  if (typeof startTime !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    throw new HttpsError("invalid-argument", "Choose an available time.");
  }
  if (typeof customerName !== "string" || customerName.trim().length < 2 || customerName.length > 100) {
    throw new HttpsError("invalid-argument", "Enter your full name.");
  }
  if (typeof phone !== "string" || !/^[+()\d\s-]{7,30}$/.test(phone.trim())) {
    throw new HttpsError("invalid-argument", "Enter a valid phone number.");
  }
  if (whatsapp !== undefined && (typeof whatsapp !== "string" || whatsapp.length > 30)) {
    throw new HttpsError("invalid-argument", "Enter a valid WhatsApp number.");
  }
  if (email !== undefined && (typeof email !== "string" || email.length > 200)) {
    throw new HttpsError("invalid-argument", "Enter a valid email address.");
  }
  if (notes !== undefined && (typeof notes !== "string" || notes.length > 500)) {
    throw new HttpsError("invalid-argument", "Notes must be 500 characters or fewer.");
  }

  const serviceRef = db.doc(`services/${serviceId}`);
  const reservationRef = db.collection("reservations").doc();
  const lockRef = db.doc(`reservationLocks/${date}`);
  let reference = "";

  await db.runTransaction(async (transaction) => {
    await transaction.get(lockRef);
    const serviceSnapshot = await transaction.get(serviceRef);
    const service = validateService(serviceSnapshot.data());
    const slots = await availableSlots(date, service, serviceId, transaction);
    if (!slots.includes(startTime)) {
      throw new HttpsError("already-exists", "That time is no longer available. Please choose another slot.");
    }
    reference = `M13-${randomBytes(4).toString("hex").toUpperCase()}`;
    transaction.set(lockRef, { updatedAt: Timestamp.now() });
    transaction.create(reservationRef, {
      reference,
      customerName: customerName.trim(),
      phone: phone.trim(),
      whatsapp: typeof whatsapp === "string" && whatsapp.trim() ? whatsapp.trim() : phone.trim(),
      email: typeof email === "string" && email.trim() ? email.trim() : null,
      notes: typeof notes === "string" && notes.trim() ? notes.trim() : null,
      serviceId,
      serviceName: service.name,
      date,
      startTime,
      endTime: fromMinutes(toMinutes(startTime) + service.durationMinutes),
      durationMinutes: service.durationMinutes,
      priceEgp: service.priceEgp,
      status: "pending",
      createdAt: Timestamp.now(),
    });
  });

  return { reference, status: "pending" as const };
});
