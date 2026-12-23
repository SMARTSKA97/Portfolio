// Bound JSON arrays keep feedback and labels out of query text.
export function importStatements(traffic,feedback){
 return [
  ['LOCK TABLE portfolio.traffic, portfolio.feedback IN ACCESS EXCLUSIVE MODE'],
  [`DO $$ BEGIN
    IF EXISTS(SELECT FROM portfolio.traffic) OR EXISTS(SELECT FROM portfolio.feedback)
    THEN RAISE EXCEPTION 'Target must be empty'; END IF;
  END $$`],
  ['INSERT INTO portfolio.traffic SELECT * FROM jsonb_populate_recordset(NULL::portfolio.traffic,$1::jsonb)',[JSON.stringify(traffic)]],
  ['INSERT INTO portfolio.feedback SELECT * FROM jsonb_populate_recordset(NULL::portfolio.feedback,$1::jsonb)',[JSON.stringify(feedback)]],
  [`SELECT setval('portfolio.feedback_id_seq',COALESCE(MAX(id),0)+1,false) FROM portfolio.feedback`],
  [`SELECT count(*)::int AS counters,(SELECT count(*)::int FROM portfolio.feedback) AS messages FROM portfolio.traffic`]
 ]
}
