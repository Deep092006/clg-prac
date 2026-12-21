// deadline helpers: IST display and time left in words

// "29 Dec 2026, 11:59 PM IST"
export function formatIst(date: Date) {

  const text = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${text.replace("am", "AM").replace("pm", "PM")} IST`;
}

// "3 days left", "5 hours left", "Deadline passed"
export function timeLeft(deadline: Date) {

  const diffMs = deadline.getTime() - Date.now();

  if (diffMs <= 0) {
    return "Deadline passed";
  }

  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 60) {
    return minutes === 1 ? "1 minute left" : `${minutes} minutes left`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return hours === 1 ? "1 hour left" : `${hours} hours left`;
  }

  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day left" : `${days} days left`;
}
