"""Comprehensive Test Suite for Multi-Make Indian Balance Parser & ZPLP-1 Anti-Fraud State Machine."""

from __future__ import annotations

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))

from scale_parser_and_emulator import (  # noqa: E402
    FrameStatus,
    UnitMode,
    ZplpState,
    ZplpZeroPanGuard,
    parse_scale_frame,
    run_replay,
)


class HardwareProtocolAndZplpTests(unittest.TestCase):
    def test_essae_ds852g_and_vibra_slashed_8n2(self) -> None:
        f1 = parse_scale_frame("ST,GS,+  40.000 g\r\n")
        self.assertEqual(f1.status, FrameStatus.OK)
        self.assertEqual(f1.weight_mg, 40_000)
        self.assertTrue(f1.stable)

        f2 = parse_scale_frame("+ 0040.00/0 G  S\r\n")
        self.assertEqual(f2.status, FrameStatus.OK)
        self.assertEqual(f2.weight_mg, 40_000)
        self.assertEqual(f2.make, "essae_vibra")

    def test_mettler_toledo_mt_sics_stable_dynamic_and_overload(self) -> None:
        st = parse_scale_frame("S S     38.120 g\r\n")
        self.assertEqual(st.status, FrameStatus.OK)
        self.assertEqual(st.weight_mg, 38_120)

        dyn = parse_scale_frame("S D     38.115 g\r\n")
        self.assertEqual(dyn.status, FrameStatus.UNSTABLE)
        self.assertFalse(dyn.stable)

        ov = parse_scale_frame("S +\r\n")
        self.assertEqual(ov.status, FrameStatus.OVERLOAD)

        ul = parse_scale_frame("S -\r\n")
        self.assertEqual(ul.status, FrameStatus.UNDERLOAD)

    def test_sartorius_sbi_bracketed_class2_and_blank_unit_unstable(self) -> None:
        st = parse_scale_frame("+  123.5[6] g\r\n")
        self.assertEqual(st.status, FrameStatus.OK)
        self.assertEqual(st.weight_mg, 123_560)
        self.assertEqual(st.make, "sartorius_sbi")

        us = parse_scale_frame("+  123.5[6]    \r\n")
        self.assertEqual(us.status, FrameStatus.UNSTABLE)
        self.assertFalse(us.stable)

    def test_citizen_aczet_reversed_lf_cr_terminator(self) -> None:
        cit = parse_scale_frame(b"S +   40.000 g\n\r")
        self.assertEqual(cit.status, FrameStatus.OK)
        self.assertEqual(cit.weight_mg, 40_000)
        self.assertTrue(cit.stable)

    def test_tola_rig_v2_not_for_trade_and_checksum(self) -> None:
        rig = parse_scale_frame("TOLA2,ST,GS,+  40.000 g,mg=40000,d=1,st=LK,ft=0,seq=42\r\n")
        self.assertEqual(rig.status, FrameStatus.OK)
        self.assertEqual(rig.weight_mg, 40_000)
        self.assertFalse(rig.for_trade)

        tampered = parse_scale_frame("TOLA2,ST,GS,+  40.000 g,mg=45000,d=1,st=LK,ft=0,seq=42\r\n")
        self.assertEqual(tampered.status, FrameStatus.MALFORMED)

    def test_carat_unit_rejected_on_gold_but_exact_integer_on_stones(self) -> None:
        rejected = parse_scale_frame("ST,GS,+   2.500 ct\r\n", unit_mode=UnitMode.GOLD_GRAMS)
        self.assertEqual(rejected.status, FrameStatus.INVALID_UNIT)

        accepted = parse_scale_frame("ST,GS,+   2.500 ct\r\n", unit_mode=UnitMode.CARAT_STONES)
        self.assertEqual(accepted.status, FrameStatus.OK)
        self.assertEqual(accepted.weight_mg, 500)  # 2.500 ct * 200 mg/ct = 500 mg exact!

        tola_unit = parse_scale_frame("ST,GS,+   1.000 tola\r\n")
        self.assertEqual(tola_unit.status, FrameStatus.INVALID_UNIT)

    def test_zplp1_normal_lock_vs_tare_fraud_and_skip_zero(self) -> None:
        state, mg, warn = run_replay("normal_40g_issue_essae")
        self.assertEqual(state, ZplpState.LOCKED)
        self.assertEqual(mg, 40_000)
        self.assertEqual(warn, "")

        state_nt, mg_nt, warn_nt = run_replay("hidden_pre_tare_fraud")
        self.assertEqual(state_nt, ZplpState.FAULT_ROLLBACK)
        self.assertIsNone(mg_nt)
        self.assertIn("NET_TARE_FORBIDDEN", warn_nt)

        state_skip, mg_skip, warn_skip = run_replay("skip_zero_pan_attempt")
        self.assertEqual(state_skip, ZplpState.AWAITING_ZERO)
        self.assertIsNone(mg_skip)
        self.assertIn("ZERO_PAN_CHECK_REQUIRED", warn_skip)

    def test_zplp1_fan_draft_oscillation_and_warm_gold_convection_and_disconnect(self) -> None:
        state_fan, mg_fan, warn_fan = run_replay("fan_draft_oscillation")
        self.assertEqual(state_fan, ZplpState.LOADING)
        self.assertIsNone(mg_fan)
        self.assertIn("DRAFT_INSTABILITY", warn_fan)

        state_warm, mg_warm, warn_warm = run_replay("warm_soldered_gold_convection")
        self.assertEqual(state_warm, ZplpState.LOADING)
        self.assertIsNone(mg_warm)
        self.assertIn("THERMAL_CONVECTION_DRIFT", warn_warm)

        guard = ZplpZeroPanGuard()
        for i in range(3):
            guard.ingest(parse_scale_frame("ST,GS,+   0.000 g\r\n"), i * 200)
        self.assertEqual(guard.state, ZplpState.EMPTY_ZERO_VERIFIED)
        guard.on_disconnect()
        self.assertEqual(guard.state, ZplpState.AWAITING_ZERO)
        self.assertIn("CONNECTION_LOST", guard.warning)


if __name__ == "__main__":
    unittest.main()
