import { useRef, useState } from "react";
import { Button } from "@heroui/react";

import { AppTab, Header } from "@/app/Header";
import { StickyBar } from "@/app/StickyBar";
import { ChosenFiles, UploadPanel } from "@/app/UploadPanel";
import { ArrowLeftIcon } from "@/components/icons";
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
  const [chosen, setChosen] = useState<ChosenFiles | null>(null);
  const [result, setResult] = useState<DiffResult | null>(null);
  const viewRoot = useRef<HTMLDivElement>(null);

  const choose = (files: ChosenFiles | null) => {
    setResult(null);
    setChosen(files);
  };

  let body: React.ReactNode;

  if (tab === "explain") {
    body = <ExplainTab chosen={chosen} />;
  } else if (!chosen) {
    body = <UploadPanel onCompare={choose} />;
  } else {
    const View = VIEWS[chosen.kind];

    body = (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
        <div>
          <Button size="sm" variant="tertiary" onPress={() => choose(null)}>
            <ArrowLeftIcon />
            Compare other files
          </Button>
        </div>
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
    <div className="flex min-h-screen flex-col">
      <Header tab={tab} onTab={setTab} />
      <main className="flex-1">{body}</main>
    </div>
  );
}

export default App;
