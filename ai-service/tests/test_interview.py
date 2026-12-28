import unittest
from unittest.mock import Mock, patch
from app.services.interview_engine import InterviewEngine


class InterviewTests(unittest.TestCase):
    def setUp(self):
        with patch("app.services.interview_engine.get_llm_client", return_value=Mock()):
            self.engine = InterviewEngine()
        self.engine.llm.invoke.return_value.content = "Tell me about your project."

    def test_new_client_has_no_process_state(self):
        self.engine.start_interview({}, "Engineer", "junior", stateless=True)
        self.assertFalse(self.engine.sessions)

    def test_legacy_session_ends_only_after_fifteen_answers(self):
        sid = self.engine.start_interview({}, "Engineer", "junior")["sessionId"]
        for i in range(15):
            reply = self.engine.next_question(sid, "Test")
            self.assertEqual(reply["shouldEnd"], i == 14)
        self.assertNotIn(sid, self.engine.sessions)

    def test_failure_does_not_advance(self):
        sid = self.engine.start_interview({}, "Engineer", "junior")["sessionId"]
        self.engine.llm.invoke.side_effect = TimeoutError()
        with self.assertRaises(TimeoutError):
            self.engine.next_question(sid, "Test")
        self.assertEqual(len(self.engine.sessions[sid][1]), 0)
