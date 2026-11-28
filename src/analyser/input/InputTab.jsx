// The Input tab: the only editable tab. Each section is its own file.
import PropertySection from "./PropertySection.jsx";
import ScoresSection from "./ScoresSection.jsx";
import MoneySection from "./MoneySection.jsx";
import RepairsSection from "./RepairsSection.jsx";
import ConfirmSection from "./ConfirmSection.jsx";

export default function InputTab(props) {
  return (
    <div className="nsa-stack">
      <PropertySection {...props} />
      <ScoresSection {...props} />
      <MoneySection {...props} />
      <RepairsSection {...props} />
      <ConfirmSection {...props} />
    </div>
  );
}
