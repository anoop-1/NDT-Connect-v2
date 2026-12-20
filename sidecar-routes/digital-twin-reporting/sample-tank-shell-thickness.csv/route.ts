// Sample shell thickness grid in the format the Atlantis DT app parses (Location = elevation, S1..Sn = readings, mm).
export const dynamic = 'force-static';
const rows = [
  ['Location', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
  ['h1', '12.4', '12.1', '11.2', '10.6', '11.8', '12.3', '12.5', '12.2'],
  ['h2', '12.5', '12.3', '11.9', '11.4', '12.0', '12.4', '12.6', '12.4'],
  ['h3', '12.6', '12.5', '12.4', '12.2', '12.3', '12.5', '12.6', '12.5'],
  ['h4', '12.6', '12.6', '12.5', '12.5', '12.4', '9.8', '12.1', '12.6'],
  ['h5', '12.7', '12.6', '12.6', '12.5', '12.5', '12.4', '12.6', '12.7'],
  ['h6', '12.7', '12.7', '12.6', '12.6', '12.6', '12.6', '12.7', '12.7'],
];
export function GET() {
  return new Response(rows.map(r => r.join(',')).join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="sample-tank-shell-thickness.csv"', 'Cache-Control': 'public, max-age=86400' },
  });
}
