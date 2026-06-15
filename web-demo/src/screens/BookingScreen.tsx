import { AlertTriangle, ArrowLeft, Bluetooth, CalendarDays, CheckCircle2, Clock3, MapPin, ScanQrCode, ShieldCheck, Star } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { Booking, BookingStatus, DemoUser, HostIncomingRequest } from "../domain/types";

type BookingFilter = "incoming" | "upcoming" | "completed" | "issues";
type DetailView = { kind: "host"; requestId: string } | { kind: "guest" } | null;

type Props = {
  booking: Booking | null;
  host?: DemoUser;
  incomingRequests: HostIncomingRequest[];
  onAcceptIncoming: (requestId: string) => void;
  onRejectIncoming: (requestId: string) => void;
  onHostAccept: () => void;
  onHostReject: () => void;
  onGuestCheckIn: () => void;
  onHostCheckIn: () => void;
  onGuestComplete: () => void;
  onHostComplete: () => void;
  onCancel: () => void;
  onNoShow: () => void;
  onDispute: () => void;
};

const issueStatuses: BookingStatus[] = ["cancelled", "rejected", "dispute", "no_show"];

export function BookingScreen(props: Props) {
  const { booking, host, incomingRequests } = props;
  const [activeFilter, setActiveFilter] = useState<BookingFilter>(() => getPreferredFilter(booking, incomingRequests));
  const [detailView, setDetailView] = useState<DetailView>(null);
  const [rating, setRating] = useState(5);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const pendingIncoming = incomingRequests.filter((request) => request.status === "pending");
  const acceptedIncoming = incomingRequests.filter((request) => request.status === "accepted");
  const rejectedIncoming = incomingRequests.filter((request) => request.status === "rejected");
  const activeGuestBooking = booking && ["requested", "booked", "checked_in"].includes(booking.status) ? booking : null;
  const completedGuestBooking = booking?.status === "completed" ? booking : null;
  const issueGuestBooking = booking && issueStatuses.includes(booking.status) ? booking : null;

  const preferredFilter = useMemo<BookingFilter>(() => getPreferredFilter(booking, incomingRequests), [booking, incomingRequests]);

  useEffect(() => {
    setActiveFilter(preferredFilter);
  }, [preferredFilter]);

  const counts = {
    incoming: pendingIncoming.length,
    upcoming: (activeGuestBooking ? 1 : 0) + acceptedIncoming.length,
    completed: completedGuestBooking ? 1 : 0,
    issues: (issueGuestBooking ? 1 : 0) + rejectedIncoming.length
  };

  const closeDetails = () => setDetailView(null);
  const hostDetailRequest =
    detailView?.kind === "host" ? incomingRequests.find((request) => request.id === detailView.requestId) : undefined;

  if (detailView?.kind === "host" && hostDetailRequest) {
    return (
      <BookingDetailShell title="Host booking" onBack={closeDetails}>
        <HostBookingDetail request={hostDetailRequest} />
      </BookingDetailShell>
    );
  }

  if (detailView?.kind === "guest" && booking && host) {
    return (
      <BookingDetailShell title="Guest booking" onBack={closeDetails}>
        <GuestBookingDetail
          booking={booking}
          host={host}
          onHostAccept={() => {
            props.onHostAccept();
            setActiveFilter("upcoming");
          }}
          onHostReject={() => {
            props.onHostReject();
            setActiveFilter("issues");
            closeDetails();
          }}
          onGuestCheckIn={props.onGuestCheckIn}
          onHostCheckIn={props.onHostCheckIn}
          onGuestComplete={props.onGuestComplete}
          onHostComplete={() => {
            props.onHostComplete();
            setActiveFilter("completed");
          }}
          onCancel={() => {
            props.onCancel();
            setActiveFilter("issues");
            closeDetails();
          }}
          onNoShow={() => {
            props.onNoShow();
            setActiveFilter("issues");
            closeDetails();
          }}
          onDispute={() => {
            props.onDispute();
            setActiveFilter("issues");
            closeDetails();
          }}
        />
      </BookingDetailShell>
    );
  }

  return (
    <section className="screen">
      <p className="eyebrow">Bookings</p>
      <h2>Bookings</h2>

      <div className="booking-tabs" aria-label="Booking filters">
        {(["incoming", "upcoming", "completed", "issues"] as BookingFilter[]).map((filter) => (
          <button key={filter} className={activeFilter === filter ? "active" : ""} type="button" onClick={() => setActiveFilter(filter)}>
            <span>{filterLabel(filter)}</span>
            <small>{counts[filter]}</small>
          </button>
        ))}
      </div>

      <BookingCalendar counts={counts} />

      {activeFilter === "incoming" && (
        <IncomingPane
          requests={pendingIncoming}
          onAccept={(requestId) => {
            props.onAcceptIncoming(requestId);
            setActiveFilter("upcoming");
          }}
          onReject={(requestId) => {
            props.onRejectIncoming(requestId);
            setActiveFilter("issues");
          }}
        />
      )}

      {activeFilter === "upcoming" && (
        <UpcomingPane
          acceptedIncoming={acceptedIncoming}
          booking={activeGuestBooking}
          host={host}
          onOpenHostDetail={(requestId) => setDetailView({ kind: "host", requestId })}
          onOpenGuestDetail={() => setDetailView({ kind: "guest" })}
        />
      )}

      {activeFilter === "completed" && (
        <CompletedPane
          booking={completedGuestBooking}
          host={host}
          rating={rating}
          reviewSubmitted={reviewSubmitted}
          onRate={setRating}
          onSubmitReview={() => setReviewSubmitted(true)}
        />
      )}

      {activeFilter === "issues" && <IssuesPane booking={issueGuestBooking} host={host} rejectedIncoming={rejectedIncoming} />}
    </section>
  );
}

function getPreferredFilter(booking: Booking | null, incomingRequests: HostIncomingRequest[]): BookingFilter {
  const hasRejectedIncoming = incomingRequests.some((request) => request.status === "rejected");
  const hasAcceptedIncoming = incomingRequests.some((request) => request.status === "accepted");

  if ((booking && issueStatuses.includes(booking.status)) || hasRejectedIncoming) return "issues";
  if (booking?.status === "completed") return "completed";
  if ((booking && ["requested", "booked", "checked_in"].includes(booking.status)) || hasAcceptedIncoming) return "upcoming";
  return "incoming";
}

function filterLabel(filter: BookingFilter) {
  if (filter === "incoming") return "Incoming";
  if (filter === "upcoming") return "Upcoming";
  if (filter === "completed") return "Completed";
  return "Issues";
}

function BookingCalendar({ counts }: { counts: Record<BookingFilter, number> }) {
  const todayCount = counts.incoming + counts.upcoming;
  const totalCount = todayCount + counts.completed + counts.issues;

  return (
    <div className="booking-calendar" aria-label="Booking calendar">
      <div className="booking-calendar-title">
        <CalendarDays size={17} />
        <span>Calendar</span>
      </div>
      <button className="active" type="button">
        <strong>Today</strong>
        <small>{todayCount} active</small>
      </button>
      <button type="button">
        <strong>Tomorrow</strong>
        <small>0 planned</small>
      </button>
      <button type="button">
        <strong>All</strong>
        <small>{totalCount} total</small>
      </button>
    </div>
  );
}

function EmptyBookingPane({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <p className="muted">{copy}</p>
    </div>
  );
}

function IncomingPane({
  requests,
  onAccept,
  onReject
}: {
  requests: HostIncomingRequest[];
  onAccept: (requestId: string) => void;
  onReject: (requestId: string) => void;
}) {
  if (requests.length === 0) {
    return <EmptyBookingPane title="No incoming requests" copy="New requests from nearby users will appear here." />;
  }

  return (
    <div className="booking-pane">
      <h2>Incoming requests</h2>
      {requests.map((request) => (
        <IncomingRequestCard key={request.id} request={request} onAccept={onAccept} onReject={onReject} />
      ))}
    </div>
  );
}

function IncomingRequestCard({
  request,
  onAccept,
  onReject
}: {
  request: HostIncomingRequest;
  onAccept: (requestId: string) => void;
  onReject: (requestId: string) => void;
}) {
  return (
    <div className="incoming-card">
      <div className="incoming-person">
        <img src={request.guestAvatar} alt="" />
        <span>
          <strong>
            {request.guestName}, {request.guestAge}
          </strong>
          <small>
            {request.distanceKm} km · {request.rating} rating
          </small>
        </span>
        <b>{request.price} TIME</b>
      </div>

      <div className="incoming-details">
        <div>
          <span>Slot</span>
          <strong>{request.slot}</strong>
        </div>
        <div>
          <span>Duration</span>
          <strong>{request.duration} min</strong>
        </div>
        <div>
          <span>Place</span>
          <strong>{request.place}</strong>
        </div>
        <div>
          <span>Payment</span>
          <strong>Escrow held by guest</strong>
        </div>
      </div>

      <div className="risk-card">
        <span>Risk signals</span>
        {request.riskSignals.map((signal) => (
          <strong key={signal}>
            <ShieldCheck size={15} />
            {signal}
          </strong>
        ))}
      </div>

      <div className="request-actions">
        <button className="primary-button compact-action" type="button" onClick={() => onAccept(request.id)}>
          Accept incoming
        </button>
        <button className="ghost-button stretch compact-action" type="button" onClick={() => onReject(request.id)}>
          Reject incoming
        </button>
      </div>
    </div>
  );
}

function UpcomingPane({
  acceptedIncoming,
  booking,
  host,
  onOpenHostDetail,
  onOpenGuestDetail
}: {
  acceptedIncoming: HostIncomingRequest[];
  booking: Booking | null;
  host?: DemoUser;
  onOpenHostDetail: (requestId: string) => void;
  onOpenGuestDetail: () => void;
}) {
  if (!booking && acceptedIncoming.length === 0) {
    return <EmptyBookingPane title="No upcoming bookings" copy="Accepted incoming requests and guest bookings will appear here." />;
  }

  return (
    <div className="booking-pane">
      <h2>Upcoming</h2>
      {booking && host && (
        <GuestUpcomingCard
          booking={booking}
          host={host}
          onOpenDetail={onOpenGuestDetail}
        />
      )}
      {acceptedIncoming.map((request) => (
        <AcceptedIncomingCard key={request.id} request={request} onOpenDetail={onOpenHostDetail} />
      ))}
    </div>
  );
}

function AcceptedIncomingCard({
  request,
  onOpenDetail
}: {
  request: HostIncomingRequest;
  onOpenDetail: (requestId: string) => void;
}) {
  return (
    <div className="booking-overview-card">
      <div className="booking-overview-main">
        <img src={request.guestAvatar} alt="" />
        <div>
          <span>Host booking</span>
          <strong>Incoming accepted</strong>
          <small>Check-in opens for {request.guestName}</small>
        </div>
        <b>{request.price} TIME</b>
      </div>

      <div className="booking-overview-meta">
        <div>
          <span>When</span>
          <strong>{request.slot}</strong>
        </div>
        <div>
          <span>Payment</span>
          <strong>Escrow held by guest</strong>
        </div>
      </div>
      <button className="ghost-button stretch compact-action" type="button" onClick={() => onOpenDetail(request.id)}>
        Open host details
      </button>
    </div>
  );
}

function GuestUpcomingCard({
  booking,
  host,
  onOpenDetail
}: {
  booking: Booking;
  host: DemoUser;
  onOpenDetail: () => void;
}) {
  const checkInCount = Number(booking.guestCheckedIn) + Number(booking.hostCheckedIn);
  const isRequested = booking.status === "requested";

  return (
    <div className="booking-overview-card">
      <div className="booking-overview-main">
        <img src={host.avatar} alt="" />
        <div>
          <span>Guest booking</span>
          <strong>{isRequested ? "Request sent" : "Host accepted request"}</strong>
          <small>{host.name} · {booking.duration} min</small>
        </div>
        <b>{booking.price} TIME</b>
      </div>

      <div className="booking-overview-meta">
        <div>
          <span>Status</span>
          <strong>{isRequested ? "Waiting for host" : `Check-in ${checkInCount}/2`}</strong>
        </div>
        <div>
          <span>Escrow</span>
          <strong>{booking.price} TIME held</strong>
        </div>
      </div>

      <button className="ghost-button stretch compact-action" type="button" onClick={onOpenDetail}>
        Open guest details
      </button>
    </div>
  );
}

function BookingDetailShell({
  title,
  onBack,
  children
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <section className="screen booking-detail-screen">
      <button className="ghost-button detail-back" type="button" onClick={onBack}>
        <ArrowLeft size={17} />
        Back to bookings
      </button>
      <p className="eyebrow detail-eyebrow">Booking detail</p>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function HostBookingDetail({ request }: { request: HostIncomingRequest }) {
  const hostCode = `HOST-${request.id.slice(-4).toUpperCase()}`;

  return (
    <>
      <div className="detail-card">
        <span>Participants</span>
        <div className="participant-row">
          <img src={request.guestAvatar} alt="" />
          <div>
            <strong>
              You host {request.guestName}, {request.guestAge}
            </strong>
            <small>
              {request.distanceKm} km away · {request.rating} rating
            </small>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <span>When</span>
          <strong>{request.slot}</strong>
        </div>
        <div>
          <span>Place</span>
          <strong>{request.place}</strong>
        </div>
        <div>
          <span>Duration</span>
          <strong>{request.duration} min</strong>
        </div>
        <div>
          <span>Price</span>
          <strong>{request.price} TIME</strong>
        </div>
      </div>

      <div className="summary-card">
        <span>Escrow</span>
        <strong>Held by guest</strong>
        <small>{request.price} TIME is reserved until both sides confirm completion.</small>
      </div>

      <div className="handshake-card">
        <div>
          <span>Host pass</span>
          <strong>{hostCode}</strong>
          <small>Show this pass in person. Guest scan starts the check-in proof.</small>
        </div>
        <div className="qr-tile" aria-label="Host booking pass QR">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>

      <h3 className="section-title">Timeline</h3>
      <div className="timeline-card">
        <div className="done">
          <span>1</span>
          <strong>Incoming accepted</strong>
          <small>Slot is reserved for {request.guestName}.</small>
        </div>
        <div className="active">
          <span>2</span>
          <strong>Meet and scan</strong>
          <small>Both devices complete the proximity challenge at the place.</small>
        </div>
        <div>
          <span>3</span>
          <strong>Payout release</strong>
          <small>Escrow is released after two-sided completion.</small>
        </div>
      </div>
    </>
  );
}

function GuestBookingDetail({
  booking,
  host,
  onHostAccept,
  onHostReject,
  onGuestCheckIn,
  onHostCheckIn,
  onGuestComplete,
  onHostComplete,
  onCancel,
  onNoShow,
  onDispute
}: {
  booking: Booking;
  host: DemoUser;
  onHostAccept: () => void;
  onHostReject: () => void;
  onGuestCheckIn: () => void;
  onHostCheckIn: () => void;
  onGuestComplete: () => void;
  onHostComplete: () => void;
  onCancel: () => void;
  onNoShow: () => void;
  onDispute: () => void;
}) {
  const handshakeReady = booking.guestCheckedIn && booking.hostCheckedIn;
  const bookingCode = `MT-${booking.id.slice(0, 3).toUpperCase()}-${booking.price}T`;
  const isRequested = booking.status === "requested";

  return (
    <>
      <div className="detail-card">
        <span>Participants</span>
        <div className="participant-row">
          <img src={host.avatar} alt="" />
          <div>
            <strong>
              {host.name}, {host.age}
            </strong>
            <small>
              You are guest · {host.distanceKm} km away · {host.rating} rating
            </small>
          </div>
        </div>
      </div>

      <div className={isRequested ? "outcome-card warning" : "outcome-card booked"}>
        {isRequested ? <Clock3 size={24} /> : <CheckCircle2 size={23} />}
        <span>{isRequested ? "Request sent" : "Host accepted request"}</span>
        <strong>{isRequested ? "Waiting for host" : booking.place}</strong>
        <small>
          {booking.price} TIME held in escrow · {booking.slot} · {isRequested ? "host decision pending" : "check-in open"}
        </small>
      </div>

      <div className="summary-card">
        <span>Escrow</span>
        <strong>{booking.escrowStatus === "held" ? "Held" : escrowLabel(booking.escrowStatus)}</strong>
        <small>
          {booking.price} TIME escrow · {booking.fee} TIME service fee · {booking.reward} TIME reward after completion
        </small>
      </div>

      <div className="detail-grid">
        <div>
          <span>When</span>
          <strong>{booking.slot}</strong>
        </div>
        <div>
          <span>Place</span>
          <strong>{booking.place}</strong>
        </div>
        <div>
          <span>Duration</span>
          <strong>{booking.duration} min</strong>
        </div>
        <div>
          <span>Booking code</span>
          <strong>{bookingCode}</strong>
        </div>
      </div>

      {isRequested && (
        <div className="host-controls">
          <span>Demo remote host decision</span>
          <button className="primary-button compact-action" type="button" onClick={onHostAccept}>
            Accept request
          </button>
          <button className="ghost-button stretch" type="button" onClick={onHostReject}>
            Reject request
          </button>
        </div>
      )}

      <h3 className="section-title">Check-in</h3>
      <div className="method-stack">
        <div className={booking.guestCheckedIn ? "method done" : "method"}>
          <ScanQrCode size={18} />
          <span>
            <strong>Scan host pass</strong>
            <small>QR or short pass from the other device.</small>
          </span>
        </div>
        <div className={booking.hostCheckedIn ? "method done" : "method"}>
          <Bluetooth size={18} />
          <span>
            <strong>Host scans you</strong>
            <small>Second direction blocks remote one-sided check-in.</small>
          </span>
        </div>
        <div className={handshakeReady ? "method done" : "method"}>
          <MapPin size={18} />
          <span>
            <strong>Time and location window</strong>
            <small>Used as supporting risk signal.</small>
          </span>
        </div>
      </div>

      <div className="action-grid">
        <button onClick={onGuestCheckIn} type="button" disabled={isRequested || booking.guestCheckedIn}>
          I scanned host
        </button>
        <button onClick={onHostCheckIn} type="button" disabled={isRequested || booking.hostCheckedIn}>
          Host scanned me
        </button>
        <button onClick={onGuestComplete} type="button" disabled={isRequested || !handshakeReady || booking.guestCompleted}>
          I completed
        </button>
        <button onClick={onHostComplete} type="button" disabled={isRequested || !handshakeReady || booking.hostCompleted}>
          Host completed
        </button>
      </div>

      <h3 className="section-title">Timeline</h3>
      <div className="timeline-card">
        <div className="done">
          <span>1</span>
          <strong>TIME held</strong>
          <small>Funds are reserved while the meeting is active.</small>
        </div>
        <div className="active">
          <span>2</span>
          <strong>{isRequested ? "Host decision" : "Check-in proof"}</strong>
          <small>{isRequested ? "Host accepts or rejects before check-in opens." : "Both devices should exchange the same live challenge."}</small>
        </div>
        <div>
          <span>3</span>
          <strong>Release or resolve</strong>
          <small>Escrow releases, refunds or moves to arbitration based on outcome.</small>
        </div>
      </div>

      <div className="action-grid">
        <button onClick={onCancel} type="button" disabled={booking.escrowStatus !== "held"}>
          Cancel/refund
        </button>
        <button onClick={onNoShow} type="button" disabled={booking.escrowStatus !== "held"}>
          No-show timeout
        </button>
      </div>
      <div className="action-grid single">
        <button onClick={onDispute} type="button">
          Report issue
        </button>
      </div>
    </>
  );
}

function escrowLabel(status: Booking["escrowStatus"]) {
  if (status === "released") return "Released";
  if (status === "refunded") return "Refunded";
  if (status === "frozen") return "Frozen";
  if (status === "split") return "Split";
  return "None";
}

function CompletedPane({
  booking,
  host,
  rating,
  reviewSubmitted,
  onRate,
  onSubmitReview
}: {
  booking: Booking | null;
  host?: DemoUser;
  rating: number;
  reviewSubmitted: boolean;
  onRate: (rating: number) => void;
  onSubmitReview: () => void;
}) {
  if (!booking || !host) {
    return <EmptyBookingPane title="No completed bookings" copy="Finished meetings and reviews will appear here." />;
  }

  return (
    <div className="booking-pane">
      <h2>Completed</h2>
      <div className="outcome-card success">
        <CheckCircle2 size={24} />
        <span>Meeting completed</span>
        <strong>Escrow released</strong>
        <small>Payment released to host · {booking.reward} TIME reward pending review</small>
      </div>

      <div className="summary-card">
        <span>Safety result</span>
        <strong>Both devices confirmed the meeting</strong>
        <small>QR/pass challenge, two-sided scan and completion signals are attached to this booking.</small>
      </div>

      <div className="review-card">
        <span>{reviewSubmitted ? "Review submitted" : "Review this meet"}</span>
        <strong>{reviewSubmitted ? "Thanks, reputation updated" : "How was the meeting?"}</strong>
        <div className="star-row" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((item) => (
            <button
              key={item}
              className={item <= rating ? "active" : ""}
              onClick={() => onRate(item)}
              type="button"
              aria-label={`${item} stars`}
            >
              <Star size={18} />
            </button>
          ))}
        </div>
        <button className="primary-button compact-action" onClick={onSubmitReview} type="button" disabled={reviewSubmitted}>
          {reviewSubmitted ? "Submitted" : "Submit review"}
        </button>
      </div>
    </div>
  );
}

function IssuesPane({
  booking,
  host,
  rejectedIncoming
}: {
  booking: Booking | null;
  host?: DemoUser;
  rejectedIncoming: HostIncomingRequest[];
}) {
  if (!booking && rejectedIncoming.length === 0) {
    return <EmptyBookingPane title="No issues" copy="Cancelled, rejected and disputed bookings will appear here." />;
  }

  return (
    <div className="booking-pane">
      <h2>Issues</h2>
      {booking && host && <GuestIssueCard booking={booking} host={host} />}
      {rejectedIncoming.map((request) => (
        <RejectedIncomingCard key={request.id} request={request} />
      ))}
    </div>
  );
}

function GuestIssueCard({ booking, host }: { booking: Booking; host: DemoUser }) {
  if (booking.status === "dispute") {
    return (
      <div className="booking-pane-section">
        <h2>
          {host.name} · {booking.duration} min
        </h2>

        <div className="outcome-card danger">
          <AlertTriangle size={24} />
          <span>Issue reported</span>
          <strong>Escrow frozen</strong>
          <small>{booking.price} TIME is locked until moderator arbitration. Reward is blocked.</small>
        </div>

        <div className="timeline-card">
          <div className="done">
            <span>1</span>
            <strong>Report received</strong>
            <small>Meeting evidence is attached to the booking.</small>
          </div>
          <div className="active">
            <span>2</span>
            <strong>Admin arbitration</strong>
            <small>Operator decides release, refund, split or freeze.</small>
          </div>
          <div>
            <span>3</span>
            <strong>Ledger resolution</strong>
            <small>Wallet history will show the final decision.</small>
          </div>
        </div>
      </div>
    );
  }

  if (booking.status === "cancelled") {
    return (
      <div className="booking-pane-section">
        <h2>
          {host.name} · {booking.duration} min
        </h2>

        <div className="outcome-card warning">
          <Clock3 size={24} />
          <span>Cancelled before meeting</span>
          <strong>Escrow refunded</strong>
          <small>{booking.price} TIME returned to available balance. Reward was not created.</small>
        </div>

        <div className="summary-card">
          <span>Rule used</span>
          <strong>Early cancellation</strong>
          <small>For the demo this state shows full refund. Production rules should separate early, late and no-show.</small>
        </div>
      </div>
    );
  }

  if (booking.status === "rejected") {
    return (
      <div className="booking-pane-section">
        <h2>
          {host.name} · {booking.duration} min
        </h2>

        <div className="outcome-card warning">
          <Clock3 size={24} />
          <span>Host rejected request</span>
          <strong>Escrow refunded</strong>
          <small>{booking.price} TIME returned to available balance. Choose another slot or person nearby.</small>
        </div>

        <div className="summary-card">
          <span>Requested slot</span>
          <strong>{booking.slot}</strong>
          <small>No meeting was created, check-in stayed closed and reward was not created.</small>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-pane-section">
      <h2>
        {host.name} · {booking.duration} min
      </h2>

      <div className="outcome-card warning">
        <Clock3 size={24} />
        <span>No-show timeout</span>
        <strong>Escrow moved to review</strong>
        <small>{booking.price} TIME stays frozen until no-show rules resolve the booking.</small>
      </div>

      <div className="timeline-card">
        <div className="done">
          <span>1</span>
          <strong>Booking window expired</strong>
          <small>Accepted request did not receive a completed two-sided meeting signal.</small>
        </div>
        <div className="active">
          <span>2</span>
          <strong>Admin rules decide</strong>
          <small>Production rules can refund, pay out, split, or escalate based on evidence.</small>
        </div>
        <div>
          <span>3</span>
          <strong>Ledger resolution</strong>
          <small>The final decision is posted back into wallet history.</small>
        </div>
      </div>
    </div>
  );
}

function RejectedIncomingCard({ request }: { request: HostIncomingRequest }) {
  return (
    <div className="booking-pane-section">
      <h2>Incoming rejected</h2>

      <div className="outcome-card warning">
        <Clock3 size={24} />
        <span>Slot released</span>
        <strong>No escrow moved</strong>
        <small>
          {request.guestName} can choose another host or slot. Your availability stays open.
        </small>
      </div>

      <div className="summary-card">
        <span>Rejected request</span>
        <strong>
          {request.slot} · {request.duration} min
        </strong>
        <small>
          {request.price} TIME · {request.place}
        </small>
      </div>
    </div>
  );
}
