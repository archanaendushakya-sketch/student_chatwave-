/**
 * dateExtractor — Utility to detect dates in text strings.
 * Used to identify dates in bot responses for calendar integration.
 */

/**
 * Extract potential dates from a text string.
 * Looks for common date patterns.
 *
 * @param {string} text - The text to search for dates.
 * @returns {Array<{date: string, description: string}>} Array of detected dates.
 */
export function extractDates(text) {
  const patterns = [
    // YYYY-MM-DD
    /(\d{4}-\d{2}-\d{2})/g,
    // DD/MM/YYYY or MM/DD/YYYY
    /(\d{1,2}\/\d{1,2}\/\d{4})/g,
    // Month DD, YYYY
    /((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4})/gi,
    // DD Month YYYY
    /(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})/gi,
    // Mon DD, YYYY (abbreviated)
    /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4})/gi,
  ];

  const dates = [];
  const seen = new Set();

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const dateStr = match[1].trim();
      if (!seen.has(dateStr)) {
        seen.add(dateStr);
        dates.push(dateStr);
      }
    }
  }

  return dates;
}

/**
 * Format a date string to a human-readable format.
 *
 * @param {string} dateStr - The date string to format.
 * @returns {string} Formatted date string or original if parsing fails.
 */
export function formatDate(dateStr) {
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}
