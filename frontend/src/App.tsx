import { useRef, useState } from "react";
import { Button } from "@heroui/react";

import { DownloadReport } from "./viewer/DownloadReport";

import { StickyBar } from "@/app/StickyBar";
import { DotGrid } from "@/components/DotGrid";
import { ArrowLeftIcon } from "@/components/icons";
import { AppTab, Header } from "@/app/Header";
import { ChosenFiles, UploadPanel } from "@/app/UploadPanel";
import { ExplainTab } from "@/explain/ExplainTab";
import { ChangeNav } from "@/viewer/ChangeNav";
import { DiffResult } from "@/viewer/navigation";
import { DocxDiffView } from "@/viewer/DocxDiffView";
import { PdfDiffView } from "@/viewer/PdfDiffView";
import { TextDiffView } from "@/viewer/TextDiffView";

const VIEWS = {
  text: TextDiffView,
  docx: DocxDiffView,
  pdf: PdfDiffView,
};

/** Shows the upload panel until two files are chosen, then the view for their kind. */
function App() {
  const [tab, setTab] = useState<AppTab>("compare");
  const inputs = useRef<() => ChosenFiles | null>(null);
  const [pending, setPending] = useState<ChosenFiles | null>(null);
  const [chosen, setChosen] = useState<ChosenFiles | null>(null);
  const [result, setResult] = useState<DiffResult | null>(null);
  const viewRoot = useRef<HTMLDivElement>(null);

  const choose = (files: ChosenFiles | null) => {
    setResult(null);
    setChosen(files);
  };

  let body: React.ReactNode;

  if (tab === "explain") {
    body = <ExplainTab chosen={chosen ?? pending} result={result} />;
  } else if (!chosen) {
    body = null;
  } else {
    const View = VIEWS[chosen.kind];

    body = (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button size="sm" variant="tertiary" onPress={() => choose(null)}>
            <ArrowLeftIcon /> Back to inputs
          </Button>
          {result && <DownloadReport files={chosen} result={result} />}
        </div>
        <h1 className="flex flex-wrap items-center gap-2 text-lg font-medium tracking-tight break-all">
          <span>{chosen.oldFile.name}</span>
          <span className="text-muted">→</span>
          <span>{chosen.newFile.name}</span>
        </h1>
        {result && (
          <StickyBar>
            <ChangeNav result={result} viewRoot={viewRoot} />
          </StickyBar>
        )}
        <div ref={viewRoot}>
          <View
            newFile={chosen.newFile}
            oldFile={chosen.oldFile}
            onResult={setResult}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell isolate flex min-h-dvh flex-col">
      <DotGrid quiet={!!chosen || tab !== "compare"} />
      <Header
        tab={tab}
        onTab={(next) => {
          if (next === "explain" && !chosen)
            setPending(inputs.current?.() ?? null);
          setTab(next);
        }}
      />
      <main className="flex-1">
        <div hidden={!!chosen || tab !== "compare"}>
          <UploadPanel ref={inputs} onCompare={choose} />
        </div>
        {body}
      </main>
    </div>
  );
}

export default App;
