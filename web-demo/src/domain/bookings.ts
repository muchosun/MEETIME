import type { Booking, DemoUser, PlaceType } from "./types";

export function createBooking(host: DemoUser, duration: number, place: PlaceType, slot: string): Booking {
  const price = host.prices.find((item) => item.duration === duration)?.time ?? host.prices[0].time;
  const fee = Math.round(price * 0.1 * 10) / 10;
  const reward = Math.round(price * 0.2 * 10) / 10;

  return {
    id: crypto.randomUUID(),
    hostId: host.id,
    duration,
    place,
    slot,
    price,
    fee,
    reward,
    status: "requested",
    hostResponse: "pending",
    escrowStatus: "held",
    guestCheckedIn: false,
    hostCheckedIn: false,
    guestCompleted: false,
    hostCompleted: false,
    requestedAt: new Date().toISOString()
  };
}

export function acceptBooking(booking: Booking): Booking {
  return {
    ...booking,
    status: "booked",
    hostResponse: "accepted",
    acceptedAt: new Date().toISOString()
  };
}

export function rejectBooking(booking: Booking): Booking {
  return {
    ...booking,
    status: "rejected",
    hostResponse: "rejected",
    escrowStatus: "refunded",
    rejectedAt: new Date().toISOString()
  };
}

export function markCheckIn(booking: Booking, actor: "guest" | "host"): Booking {
  const next = {
    ...booking,
    guestCheckedIn: actor === "guest" ? true : booking.guestCheckedIn,
    hostCheckedIn: actor === "host" ? true : booking.hostCheckedIn
  };

  return {
    ...next,
    status: next.guestCheckedIn && next.hostCheckedIn ? "checked_in" : next.status
  };
}

export function markComplete(booking: Booking, actor: "guest" | "host"): Booking {
  const next = {
    ...booking,
    guestCompleted: actor === "guest" ? true : booking.guestCompleted,
    hostCompleted: actor === "host" ? true : booking.hostCompleted
  };

  const completed = next.guestCompleted && next.hostCompleted;

  return {
    ...next,
    status: completed ? "completed" : next.status,
    escrowStatus: completed ? "released" : next.escrowStatus,
    releasedAt: completed ? new Date().toISOString() : next.releasedAt
  };
}

export function openDispute(booking: Booking): Booking {
  return {
    ...booking,
    status: "dispute",
    escrowStatus: "frozen"
  };
}

export function cancelBooking(booking: Booking): Booking {
  return {
    ...booking,
    status: "cancelled",
    escrowStatus: "refunded"
  };
}

export function markNoShow(booking: Booking): Booking {
  return {
    ...booking,
    status: "no_show",
    escrowStatus: "frozen",
    expiredAt: new Date().toISOString()
  };
}
