import { useRef, useState } from "react";
import { Button } from "@heroui/react";

import { ChosenFiles, UploadPanel } from "@/app/UploadPanel";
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
  const [chosen, setChosen] = useState<ChosenFiles | null>(null);
  const [result, setResult] = useState<DiffResult | null>(null);
  const viewRoot = useRef<HTMLDivElement>(null);

  const choose = (files: ChosenFiles | null) => {
    setResult(null);
    setChosen(files);
  };

  if (!chosen) {
    return (
      <main className="px-6">
        <UploadPanel onCompare={choose} />
      </main>
    );
  }

  const View = VIEWS[chosen.kind];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-6">
      <div>
        <Button variant="tertiary" onPress={() => choose(null)}>
          ← Compare other files
        </Button>
      </div>
      {result && (
        <div className="sticky top-0 z-10 bg-background py-2">
          <ChangeNav result={result} viewRoot={viewRoot} />
        </div>
      )}
      <div ref={viewRoot}>
        <View
          newFile={chosen.newFile}
          oldFile={chosen.oldFile}
          onResult={setResult}
        />
      </div>
    </main>
  );
}

export default App;
