import { useState } from "react";
import DealsList from "./components/DealsList.jsx";
import DealCalculator from "./components/DealCalculator.jsx";
import AnalyserScreen from "./analyser/AnalyserScreen.jsx";

export default function App() {
  const [view, setView] = useState({ screen: "list", key: 0 });
  const back = () => setView({ screen: "list", key: Date.now() });

  if (view.screen === "analyser") {
    return <AnalyserScreen dealId={view.dealId} onBack={back} onDeleted={back} />;
  }
  if (view.screen === "calculator") {
    return <DealCalculator dealId={view.dealId} onBack={back} onDeleted={back} />;
  }

  // New-model deals open the rebuilt analyser; old-app deals keep the old calculator.
  return (
    <DealsList key={view.key}
      onOpen={(dealId, isNew) => setView({ screen: isNew ? "analyser" : "calculator", dealId })} />
  );
}
