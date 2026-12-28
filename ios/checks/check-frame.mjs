// Check the encoded PNG channels directly. AppKit's colorAt conversions can
// report zero matching samples even when the screenshot contains exact RGB.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
const {data,width,height}=PNG.sync.read(readFileSync(process.argv[2]));
let hits=0;
for(let i=0;i<data.length;i+=4) {
  if (Math.abs(data[i]-21)<16 && Math.abs(data[i+1]-216)<16 &&
      Math.abs(data[i+2]-203)<16 && data[i+3]===255) hits++;
}
const expected=width*width*400/550;
console.log(`Simulator ${width}x${height}, ${hits} pixels match the test frame, expected about ${Math.round(expected)}`);
// The portrait player centers the undistorted 550 × 400 movie at full width.
if(height<=width||Math.abs(hits-expected)>expected*.05)process.exitCode=1;
