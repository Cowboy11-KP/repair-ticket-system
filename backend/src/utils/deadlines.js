const today = 'DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR)';
const active = "status NOT IN ('delivered','cancelled')";
const deadlines = {
  overdue: `due_date < ${today} AND ${active}`,
  today: `due_date = ${today} AND ${active}`,
  tomorrow: `due_date = DATE_ADD(${today}, INTERVAL 1 DAY) AND ${active}`,
};

async function countDeadlines(pool) {
  const [[row]] = await pool.query(
    `SELECT COUNT(CASE WHEN ${deadlines.overdue} THEN 1 END) AS overdue,
            COUNT(CASE WHEN ${deadlines.today} THEN 1 END) AS today,
            COUNT(CASE WHEN ${deadlines.tomorrow} THEN 1 END) AS tomorrow
     FROM tickets WHERE due_date IS NOT NULL`
  );
  return row;
}

module.exports = { deadlines, countDeadlines };
