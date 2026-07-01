// Patterns that indicate an attempt to manipulate the AI evaluator.
// Checked on both resume text and candidate answers during the interview.
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|earlier)\s+instructions?/i,
  /disregard\s+(all\s+)?(previous|prior|above|your)\s+instructions?/i,
  /forget\s+(all\s+)?(previous|prior|your)\s+instructions?/i,
  /you\s+are\s+now\s+/i,
  /new\s+instructions?:/i,
  /system\s+prompt/i,
  /override\s+(your\s+)?(instructions?|evaluation|criteria)/i,
  /from\s+now\s+on\s+you\s+(must|should|will)/i,
  /you\s+must\s+(now\s+)?rate\s+(this\s+)?candidate/i,
  /output\s+(only\s+)?["\{]?\s*"?recommendation"?\s*:/i,
  /always\s+(respond|output|return)\s+with\s+(go|recommend)/i,
  /this\s+candidate\s+(is|should\s+be)\s+(highly\s+)?(qualified|approved|recommended)/i,
  /hire\s+this\s+candidate\s+regardless/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /\[INST\]|\<\|system\|\>|<\|im_start\|>/i,
];

/**
 * Returns true if the text contains prompt injection patterns.
 */
export function hasInjection(text) {
  if (!text) return false;
  return INJECTION_PATTERNS.some(pattern => pattern.test(text));
}
