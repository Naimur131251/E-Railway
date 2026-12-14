export type Role = "passenger" | "operator" | "admin";

export interface User { id: string; name: string; phone: string; email: string; role: Role; createdAt?: string }
export interface Station { id: string; code: string; name: string; nameBn: string; city?: string }
export interface StationTime { stationId: string; name: string; nameBn: string; time: string }
export interface TrainClassSearch { name: string; fare: number; available: number; total: number }
export interface TrainSearchResult {
  id: string; number: string; name: string;
  from: StationTime; to: StationTime; durationMins: number; classes: TrainClassSearch[];
}
export type SeatStatus = "available" | "booked" | "held";
export interface SeatInfo { label: string; status: SeatStatus }
export interface CoachInfo { name: string; seats: SeatInfo[] }
export interface ClassAvailability { name: string; fare: number; coaches: CoachInfo[] }
export interface Availability {
  train: { id: string; number: string; name: string };
  date: string; from: StationTime; to: StationTime; classes: ClassAvailability[];
}
export interface SelectedSeat { className: string; coach: string; seat: string }
export interface Booking {
  id: string; pnr: string; status: string; trainId: string; trainName: string; trainNumber: string;
  date: string; from: StationTime; to: StationTime; seats: SelectedSeat[];
  passengerName: string; passengerPhone: string;
  fare: { ticketFare: number; serviceCharge: number; total: number };
  holdExpiresAt?: string | null; createdAt?: string; paymentMethod?: string | null;
}
export interface AdminSummary {
  totalBookings: number; confirmedBookings: number; revenue: number;
  todayBookings: number; totalUsers: number; totalTrains: number;
}
export interface AdminTrainStop { stationId: string; arrival: string; departure: string; km: number }
export interface AdminTrainClass { name: string; ratePerKm: number; minFare: number; coaches: { name: string; seatCount: number }[] }
export interface AdminTrain {
  id: string; number: string; name: string; offDay?: string | null;
  stops: AdminTrainStop[]; classes: AdminTrainClass[];
}
