const DAY_MINUTES = 24 * 60;

const parseClock = (value) => {
    const match = String(value || "").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;
    const hour = (Number(match[1]) % 12) + (/pm/i.test(match[3]) ? 12 : 0);
    return hour * 60 + Number(match[2]);
};

// "8:00 AM - 10:00 AM, 1:00 PM - 2:00 PM" -> [{ start: 480, end: 600 }, ...]
export const parseTimeRanges = (value) =>
    String(value || "")
        .split(",")
        .map((range) => {
            const [start, end] = range.split("-").map(parseClock);
            if (start == null || end == null) return null;
            return { start, end: end <= start ? end + DAY_MINUTES : end };
        })
        .filter(Boolean);

export const slotsOverlap = (slotA, slotB) => {
    const rangesB = parseTimeRanges(slotB);
    return parseTimeRanges(slotA).some((a) =>
        rangesB.some((b) => a.start < b.end && b.start < a.end)
    );
};

/**
 * Returns whether the slot is already booked. Must run inside a transaction:
 * the lock makes other bookings for the same court and date wait until it ends,
 * so two people cannot book the same slot at once.
 */
export const isSlotTaken = async (client, { courtId, date, timeSlot }) => {
    const dateKey = String(date).slice(0, 10);
    await client.query("SELECT pg_advisory_xact_lock($1::int, hashtext($2))", [courtId, dateKey]);

    const { rows } = await client.query(
        `SELECT time_slot FROM court_bookings
         WHERE court_id = $1
           AND LEFT(date, 10) = $2
           AND LOWER(status) NOT IN ('cancelled', 'canceled', 'rejected', 'outdated')`,
        [courtId, dateKey]
    );
    return rows.some((row) => slotsOverlap(row.time_slot, timeSlot));
};
