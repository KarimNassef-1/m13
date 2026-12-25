export type Service = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceEgp: number;
  isPublished: boolean;
  sortOrder: number;
  imageUrl?: string;
};

export type Reservation = {
  id: string;
  reference: string;
  customerName: string;
  phone: string;
  whatsapp: string;
  email?: string;
  notes?: string;
  serviceName: string;
  serviceId: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  priceEgp: number;
  status: "pending" | "confirmed" | "cancelled" | "completed" | "no-show";
  createdAt?: { toDate: () => Date };
};

export type BusinessHours = Record<
  string,
  { open: string; close: string; enabled: boolean }
>;
