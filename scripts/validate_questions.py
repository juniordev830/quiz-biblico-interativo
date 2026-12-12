"""Valida o banco exportado pelo quiz usando apenas a biblioteca padrão."""

import argparse
import json
from pathlib import Path
import sys


def validate_bank(bank):
    if not isinstance(bank, dict):
        return ["O banco deve ser um objeto JSON."]

    levels = bank.get("levels")
    if (not isinstance(levels, list) or not levels
            or not all(isinstance(level, str) and level.strip() for level in levels)):
        return ["levels deve conter uma lista de dificuldades não vazias."]
    if len(set(levels)) != len(levels):
        return ["As dificuldades em levels devem ser únicas."]

    questions = bank.get("questions")
    if not isinstance(questions, list) or not questions:
        return ["questions deve conter uma lista não vazia de perguntas."]

    errors = []
    ids = set()
    for position, question in enumerate(questions, start=1):
        prefix = f"Pergunta {position}"
        if not isinstance(question, dict):
            errors.append(f"{prefix}: deve ser um objeto.")
            continue

        for field in ("id", "book", "level", "prompt", "reference", "reasoning"):
            value = question.get(field)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{prefix}: {field} deve ser um texto não vazio.")

        question_id = question.get("id")
        if isinstance(question_id, str):
            if question_id in ids:
                errors.append(f"{prefix}: ID duplicado ({question_id}).")
            ids.add(question_id)
        if question.get("level") not in levels:
            errors.append(f"{prefix}: dificuldade ausente em levels.")

        options = question.get("options")
        valid_options = (isinstance(options, list) and len(options) == 4
                         and all(isinstance(option, str) and option.strip() for option in options))
        if not valid_options:
            errors.append(f"{prefix}: deve ter quatro alternativas não vazias.")
        elif len({option.strip() for option in options}) != 4:
            errors.append(f"{prefix}: alternativas repetidas.")

        answer = question.get("answer")
        if type(answer) is not int or not 0 <= answer < 4:
            errors.append(f"{prefix}: gabarito deve ser um inteiro entre 0 e 3.")

    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivo", nargs="?", type=Path,
                        help="Arquivo JSON; se omitido, lê da entrada padrão.")
    args = parser.parse_args()
    try:
        raw = args.arquivo.read_text(encoding="utf-8") if args.arquivo else sys.stdin.read()
        bank = json.loads(raw)
    except (OSError, UnicodeError, ValueError) as error:
        print(f"Não foi possível ler o banco: {error}", file=sys.stderr)
        return 1

    errors = validate_bank(bank)
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print(f"Banco válido: {len(bank['questions'])} perguntas, {len(bank['levels'])} dificuldades.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
