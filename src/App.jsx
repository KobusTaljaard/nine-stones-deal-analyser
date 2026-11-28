import { useState } from "react";
import DealsList from "./components/DealsList.jsx";
import AnalyserScreen from "./analyser/AnalyserScreen.jsx";

export default function App() {
  const [view, setView] = useState({ screen: "list", key: 0 });
  const back = () => setView({ screen: "list", key: Date.now() });

  if (view.screen === "analyser") {
    return <AnalyserScreen dealId={view.dealId} onBack={back} onDeleted={back} />;
  }

  return (
    <DealsList key={view.key}
      onOpen={(dealId) => setView({ screen: "analyser", dealId })} />
  );
}
