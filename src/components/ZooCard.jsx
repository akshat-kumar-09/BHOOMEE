/* The way into the zoo mission from Home. One line, one tap. */
import { Penguin } from "./ZooArt.jsx";
import "../styles/zoo.css";

export default function ZooCard({ onOpen }) {
  return (
    <button type="button" className="zoo-card" onClick={onOpen}>
      <span className="zoo-card-walk" aria-hidden="true">
        {[0, 1, 2].map((i) => <Penguin key={i} delay={i * -0.35} size={i === 2 ? 26 : 36} />)}
      </span>
      <span>
        <b className="bhumi-display">Go to the zoo</b>
        <small>Photograph someone. I'll tell you who they are.</small>
      </span>
    </button>
  );
}
