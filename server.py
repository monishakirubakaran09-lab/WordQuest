import os
import sqlite3
from contextlib import asynccontextmanager, closing
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, Path as RoutePath
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, StringConstraints

ROOT = Path(__file__).resolve().parent
DATABASE = Path(os.environ.get("LETTERTRAIL_DB", ROOT / "leaderboard.sqlite3"))
Board = Annotated[str, RoutePath(pattern=r"^(?:[A-Z]{9}|[A-Z]{16}|[A-Z]{25})$")]


class Score(BaseModel):
    nickname: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=24)]
    points: Annotated[int, Field(strict=True, ge=0, le=2**53 - 1)]


@asynccontextmanager
async def lifespan(_app):
    with closing(sqlite3.connect(DATABASE)) as db, db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS scores (
                board TEXT NOT NULL,
                nickname TEXT COLLATE NOCASE NOT NULL,
                points INTEGER NOT NULL,
                PRIMARY KEY (board, nickname)
            )
        """)
    yield


app = FastAPI(title="WordQuest", lifespan=lifespan)


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(ROOT / "dist" / "index.html", media_type="text/html")


@app.get("/api/leaderboard/{board}")
def leaderboard(board: Board) -> list[Score]:
    with closing(sqlite3.connect(DATABASE)) as db:
        rows = db.execute("""
            SELECT nickname, points FROM scores WHERE board = ?
            ORDER BY points DESC, nickname ASC LIMIT 10
        """, (board,)).fetchall()
    return [Score(nickname=nickname, points=points) for nickname, points in rows]


@app.post("/api/leaderboard/{board}", status_code=204)
def save_score(board: Board, score: Score):
    with closing(sqlite3.connect(DATABASE)) as db, db:
        db.execute("""
            INSERT INTO scores (board, nickname, points) VALUES (?, ?, ?)
            ON CONFLICT (board, nickname) DO UPDATE SET points = MAX(scores.points, excluded.points)
        """, (board, score.nickname, score.points))
