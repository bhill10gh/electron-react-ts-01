import { useEffect } from "react";
import { usePersistedPageState } from "../store/usePersistedPageState";
import type { WeatherForecast } from "../types/electron";
import DynamicGrid, { type GridColumn } from "../components/DynamicGrid.tsx";

export default function Weather() {
  const [forecasts, setForecasts] = usePersistedPageState<WeatherForecast[]>(
    "weather.forecasts",
    [],
  );
  const [loading, setLoading] = usePersistedPageState("weather.loading", true);
  const [loadedOnce, setLoadedOnce] = usePersistedPageState(
    "weather.loadedOnce",
    false,
  );

  useEffect(() => {
    if (loadedOnce && forecasts.length > 0) {
      setLoading(false);
      return;
    }

    const loadWeather = async () => {
      try {
        const data = await window.electronAPI.getWeather();
        setForecasts(data);
        setLoadedOnce(true);
      } catch (error) {
        console.error("Error loading weather:", error);
      } finally {
        setLoading(false);
      }
    };

    loadWeather();
  }, [loadedOnce, forecasts.length, setForecasts, setLoadedOnce, setLoading]);

  if (loading) return <p>Loading weather...</p>;

  if (forecasts.length === 0) {
    return <p>No weather forecasts available.</p>;
  }

  const columns: GridColumn<WeatherForecast>[] = (
    Object.keys(forecasts[0]) as (keyof WeatherForecast)[]
  ).map((key) => ({
    key,
    header: key,
  }));

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Weather Forecast</h1>
      <DynamicGrid data={forecasts} columns={columns} />
    </>
  );
}
