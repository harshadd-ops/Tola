-- 0002: allow scale_readings.source = 'manual'
-- The jeweller types the weight shown on the scale display (we never connect to a stamped
-- trade balance). The karigar's co-signature on the ISSUE/RETURN event is the check on it.
-- 'manual_dual' (both parties type the same figure) stays as it was.

ALTER TABLE scale_readings DROP CONSTRAINT IF EXISTS scale_readings_source_check;
ALTER TABLE scale_readings
  ADD CONSTRAINT scale_readings_source_check
  CHECK (source IN ('serial', 'ble', 'display_ocr', 'manual', 'manual_dual', 'simulated', 'bench_rig'));
