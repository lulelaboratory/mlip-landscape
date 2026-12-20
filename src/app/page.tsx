import MLIPExplorer from "@/components/MLIPExplorer";
import { getModelNodes } from "@/data/landscape-fill-status";

export default function HomePage() {
  return (
    <>
      {/* Give keyboard and screen reader users a shortcut before the map.
          The full text catalogue and its profile links live at /models. */}
      <section
        aria-label="About the map"
        className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-x-0 focus-within:top-14 focus-within:z-40 focus-within:bg-white focus-within:p-5 focus-within:shadow-lg dark:focus-within:bg-slate-900 [&_a]:underline"
      >
        <h1 className="font-semibold">MLIP Hub – Machine Learning Interatomic Potentials</h1>
        <p>
          Explore {getModelNodes().length} models and architectures on the map, or{" "}
          <a href="/models">browse the MLIP directory as a table</a>.
          You can also <a href="/compare">compare force fields</a> or{" "}
          <a href="/learn">learn how to choose an interatomic potential</a>.
        </p>
      </section>
      <MLIPExplorer />
    </>
  );
}
