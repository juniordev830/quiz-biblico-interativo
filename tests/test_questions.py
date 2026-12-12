"""Testes do validador e da integração com o exportador JavaScript."""

from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from scripts.validate_questions import validate_bank

ROOT = Path(__file__).resolve().parents[1]


class QuestionBankTests(unittest.TestCase):
    def setUp(self):
        self.bank = {
            "levels": ["Iniciante"],
            "questions": [{
                "id": "1", "book": "Gênesis", "level": "Iniciante",
                "prompt": "Qual é a resposta?", "options": ["A", "B", "C", "D"],
                "answer": 0, "reference": "Gênesis 1:1", "reasoning": "Explicação.",
            }],
        }

    def test_accepts_valid_bank(self):
        self.assertEqual(validate_bank(self.bank), [])

    def test_rejects_invalid_structure(self):
        for bank in (None, [], {}, {"levels": [], "questions": []},
                     {"levels": ["Iniciante"], "questions": [None]}):
            with self.subTest(bank=bank):
                self.assertTrue(validate_bank(bank))

    def test_rejects_invalid_question_fields(self):
        for field, value in (("id", " "), ("prompt", None), ("reference", ""),
                             ("reasoning", ""), ("book", ""), ("level", "Desconhecido"),
                             ("options", ["A", "A", "C", "D"]),
                             ("options", ["A", "B", "C"]),
                             ("options", ["A", "B", "C", " "]),
                             ("answer", -1), ("answer", 4), ("answer", True),
                             ("answer", 1.0)):
            with self.subTest(field=field, value=value):
                bank = deepcopy(self.bank)
                bank["questions"][0][field] = value
                self.assertTrue(validate_bank(bank))

    def test_rejects_duplicate_ids_and_levels(self):
        self.bank["questions"].append(deepcopy(self.bank["questions"][0]))
        self.assertTrue(validate_bank(self.bank))
        self.bank["questions"].pop()
        self.bank["levels"].append("Iniciante")
        self.assertTrue(validate_bank(self.bank))

    def test_exports_and_validates_real_bank(self):
        exported = subprocess.run(
            ["node", "scripts/export-questions.mjs"], cwd=ROOT,
            capture_output=True, text=True, encoding="utf-8", check=True,
        )
        bank = json.loads(exported.stdout)
        self.assertEqual(len(bank["questions"]), 24)
        self.assertEqual(validate_bank(bank), [])
        result = self.run_validator(exported.stdout)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("24 perguntas", result.stdout)

    def test_cli_returns_failure_for_invalid_input(self):
        for raw in ("", "{", json.dumps({}), json.dumps({"levels": ["Iniciante"], "questions": []})):
            with self.subTest(raw=raw):
                result = self.run_validator(raw)
                self.assertEqual(result.returncode, 1)
                self.assertTrue(result.stderr)

    def test_cli_reads_utf8_file_and_reports_missing_file(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "perguntas.json"
            path.write_text(json.dumps(self.bank, ensure_ascii=False), encoding="utf-8")
            result = self.run_validator_file(path)
            self.assertEqual(result.returncode, 0, result.stderr)
            missing = self.run_validator_file(Path(directory) / "ausente.json")
            self.assertEqual(missing.returncode, 1)
            self.assertIn("Não foi possível ler o banco", missing.stderr)

    def run_validator_file(self, path):
        return subprocess.run(
            [sys.executable, "scripts/validate_questions.py", str(path)], cwd=ROOT,
            capture_output=True, text=True, encoding="utf-8",
        )

    def run_validator(self, raw):
        return subprocess.run(
            [sys.executable, "scripts/validate_questions.py"], cwd=ROOT,
            input=raw, capture_output=True, text=True, encoding="utf-8",
        )


if __name__ == "__main__":
    unittest.main()
