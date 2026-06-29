import { useSW } from "./context/SpaceWeatherContext";
import { LightCurve } from "./components/LightCurve";
import { NowcastingPanel, HardnessRatioWidget } from "./components/Nowcasting";
import { ForecastingPanel } from "./components/Forecasting";
import { FlareCatalogue } from "./components/FlareCatalogue";
import { SunViewer } from "./components/SunViewer";
import { ImpactPanel } from "./components/ImpactPanel";

export function Dashboard() {
  const { data, currentClass, currentFlux, hardnessRatio, catalogue } = useSW();

  return (
    <div className="p-5">
      <div
        className="grid gap-5"
        style={{
          gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) minmax(0,370px)",
          maxWidth: 1700,
          margin: "0 auto",
        }}
      >
        {/* Col 1+2: Dual light curves */}
        <div className="col-span-2">
          <LightCurve data={data} />
        </div>

        {/* Col 3, rows 1–2: Sun viewer */}
        <div style={{ gridRow: "1 / 3", minHeight: 420 }}>
          <SunViewer />
        </div>

        {/* Row 2 col 1: Nowcasting */}
        <div>
          <NowcastingPanel currentClass={currentClass} currentFlux={currentFlux} />
        </div>

        {/* Row 2 col 2: Hardness ratio */}
        <div>
          <HardnessRatioWidget ratio={hardnessRatio} />
        </div>

        {/* Row 3: Forecasting */}
        <div>
          <ForecastingPanel />
        </div>

        {/* Row 3: Impact panel */}
        <div>
          <ImpactPanel />
        </div>

        {/* Row 3: Catalogue */}
        <div>
          <FlareCatalogue events={catalogue} />
        </div>
      </div>
    </div>
  );
}
