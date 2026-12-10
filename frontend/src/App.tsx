import { useState } from "react";
import { Button } from "@heroui/react";

import { ChosenFiles, UploadPanel } from "@/app/UploadPanel";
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

  if (!chosen) {
    return (
      <main className="px-6">
        <UploadPanel onCompare={setChosen} />
      </main>
    );
  }

  const View = VIEWS[chosen.kind];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-6">
      <div>
        <Button variant="tertiary" onPress={() => setChosen(null)}>
          ← Compare other files
        </Button>
      </div>
      <View newFile={chosen.newFile} oldFile={chosen.oldFile} />
    </main>
  );
}

export default App;
