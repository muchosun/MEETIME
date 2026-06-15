import type { DemoUser } from "../domain/types";

type Props = {
  user: DemoUser;
  onBook: () => void;
  onBack: () => void;
};

export function ProfileScreen({ user, onBook, onBack }: Props) {
  const slots = ["Today 18:00", "Today 19:30", "Today 21:00"];

  return (
    <section className="screen">
      <button className="ghost-button" type="button" onClick={onBack}>
        Back
      </button>
      <img className="hero-photo" src={user.avatar} alt="" />
      <div>
        <h2>
          {user.name}, {user.age}
        </h2>
        <p className="muted">
          {user.distanceKm} km away · {user.status} · {user.rating} rating
        </p>
      </div>
      <div className="badge-row">
        {user.badges.map((badge) => (
          <span key={badge}>{badge}</span>
        ))}
      </div>
      <p>{user.bio}</p>
      <div className="chip-row">
        {user.interests.map((interest) => (
          <span key={interest}>{interest}</span>
        ))}
      </div>
      <div className="price-row">
        {user.prices.map((price) => (
          <div key={price.duration}>
            <strong>{price.duration} min</strong>
            <span>{price.time} TIME</span>
          </div>
        ))}
      </div>
      <div className="summary-card">
        <span>Next available</span>
        <div className="slot-grid compact-slots">
          {slots.map((slot) => (
            <strong key={slot}>{slot}</strong>
          ))}
        </div>
        <small>Host can accept or reject each request before check-in opens.</small>
      </div>
      <button className="primary-button" type="button" onClick={onBook}>
        Book time
      </button>
    </section>
  );
}
