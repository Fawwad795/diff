import type { ChosenFiles } from "@/app/UploadPanel";
import type { DiffResult } from "./navigation";

import { Button } from "@heroui/react";
import { Download } from "lucide-react";
import { useState } from "react";

export function DownloadReport({
  files,
  result,
}: {
  files: ChosenFiles;
  result: DiffResult;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const { makeReport } = await import("./report");
      const bytes = await makeReport(files, result);
      const link = document.createElement("a");

      link.href = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
      );
      link.download =
        files.newFile.name.replace(/\.[^.]+$/, "") + "-changes.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Button isPending={busy} onPress={download}>
        <Download size={16} />
        Download PDF
      </Button>
      {failed && <p role="alert">Could not create the PDF. Please retry.</p>}
    </div>
  );
}
