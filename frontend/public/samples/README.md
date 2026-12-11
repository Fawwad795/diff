# Sample files

Invented documents for testing and for the live demo. Every course, room and name is made up. Each pair is an old and a new version; this file lists every change between them, and is the expected answer the views are checked against.

The `.docx` files were made first, and each `.pdf` was exported from its `.docx` (LibreOffice Writer, PDF export). The text in every PDF can be selected.

## Date sheet: `datesheet-old` and `datesheet-new` (`.txt`, `.docx`, `.pdf`)

A title, one line under it, a table of 25 exams (code, course title, date, time, room) and a note at the end. In the `.docx` and `.pdf` each exam is one table row; in the `.txt` it is one line.

Changes from old to new (the same in all three formats):

1. **Line under the title:** "Issued 1 December 2026." becomes "Revised 9 December 2026."
2. **Moved:** PH-102 Physics for Engineers, Tue 12 Jan 2027 → Thu 28 Jan 2027 (time and room unchanged).
3. **Moved:** CS-261 Database Systems, Mon 18 Jan 2027 → Wed 27 Jan 2027.
4. **Moved:** CS-321 Artificial Intelligence, Fri 22 Jan 2027 → Thu 28 Jan 2027.
5. **Room changed:** CS-271 Operating Systems, Hall A → Hall C.
6. **Removed:** HU-220 Professional Ethics, Wed 20 Jan 2027, 14:00, Room 105.
7. **Added:** CS-335 Natural Language Processing, Fri 22 Jan 2027, 17:00, Room 204, right after CS-331.

Rows keep their place in the table, so a moved exam is a changed row, not a move. Line by line, the diff is 6 removed and 6 added lines: changes 1 to 5 each replace one line, 6 is a removal and 7 an addition.

## Course outline: `outline-old` and `outline-new` (`.docx`, `.pdf`)

Two pages. Page 1: heading, a line under it, "About the course" (3 paragraphs), "Assessment" (a paragraph, a bar image of the assessment weights, a paragraph about the project), "Policies". Page 2: "Weekly plan", a 14-week table (week, topic, reading) and a closing paragraph.

Changes from old to new:

1. **Paragraph edited** (Policies, late work): "up to 24 hours late lose 10 percent" becomes "up to 48 hours late lose 20 percent".
2. **Paragraph edited** (Policies, office hours): "Tuesdays and Thursdays from 15:00 to 16:30 in Room 412" becomes "Mondays and Wednesdays from 14:00 to 15:30 in Room 418".
3. **Paragraph removed** (Policies, academic integrity): "All submitted work must be your own. …"
4. **Table row changed** (week 12): "Maximum flow | Ch. 24" becomes "Maximum flow and bipartite matching | Ch. 24, 25".

The image is the same in both versions.

## Two-column page: `twocol-old.pdf` and `twocol-new.pdf`

One page: a heading, a line under it, then 16 short notices in two balanced columns. Three lines change, and each changed line keeps its position, so nothing reflows:

1. Left column, "Library hours", line 2: "closes at 22:00" becomes "closes at 23:00".
2. Right column, "Shuttle", line 2: "every 20 minutes" becomes "every 15 minutes".
3. Right column, "First aid", line 2: "on duty all day." becomes "on duty all week."

A PDF line reader that does not detect columns joins each left-column line with the right-column line at the same height, which is why this pair needs side-by-side mode.
