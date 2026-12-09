// The sample pairs offered under "Try a sample". The files live in
// frontend/public/samples/ and are served under the app's base path.

import { FileKind, kindOf } from "./fileKind";

export interface SamplePair {
  id: string;
  label: string;
  oldName: string;
  newName: string;
}

export const SAMPLES: SamplePair[] = [
  {
    id: "datesheet-txt",
    label: "Date sheet (text)",
    oldName: "datesheet-old.txt",
    newName: "datesheet-new.txt",
  },
  {
    id: "datesheet-docx",
    label: "Date sheet (Word)",
    oldName: "datesheet-old.docx",
    newName: "datesheet-new.docx",
  },
  {
    id: "outline-docx",
    label: "Course outline (Word)",
    oldName: "outline-old.docx",
    newName: "outline-new.docx",
  },
  {
    id: "datesheet-pdf",
    label: "Date sheet (PDF)",
    oldName: "datesheet-old.pdf",
    newName: "datesheet-new.pdf",
  },
  {
    id: "outline-pdf",
    label: "Course outline (PDF)",
    oldName: "outline-old.pdf",
    newName: "outline-new.pdf",
  },
  {
    id: "twocol-pdf",
    label: "Two-column pages (PDF)",
    oldName: "twocol-old.pdf",
    newName: "twocol-new.pdf",
  },
];

export function sampleUrl(name: string): string {
  return import.meta.env.BASE_URL + "samples/" + name;
}

async function fetchSample(name: string): Promise<File> {
  const response = await fetch(sampleUrl(name));

  // The dev server answers a missing file with the app's index.html, so an HTML
  // reply also means the sample is not there.
  const isHtml = response.headers.get("content-type")?.includes("text/html");

  if (!response.ok || isHtml) {
    throw new Error(`Could not load the sample file ${name}`);
  }

  return new File([await response.blob()], name);
}

export interface LoadedSample {
  oldFile: File;
  newFile: File;
  kind: FileKind;
}

export async function loadSample(pair: SamplePair): Promise<LoadedSample> {
  const [oldFile, newFile] = await Promise.all([
    fetchSample(pair.oldName),
    fetchSample(pair.newName),
  ]);

  return { oldFile, newFile, kind: kindOf(pair.oldName)! };
}
