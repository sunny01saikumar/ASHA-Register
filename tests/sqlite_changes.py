"""Run from the repository root with Python 3. Uses only fictional rows."""
from pathlib import Path
import re
import sqlite3

source = Path("AshaAndroid/src/RegisterStore.java").read_text(encoding="utf-8")
db = sqlite3.connect(":memory:")
for statement in re.findall(r'"(CREATE TABLE [^"]+)"', source):
    db.execute(statement)
db.execute("INSERT INTO workers VALUES (1,'v1','salt','fixture')")
sql = re.search(r'compileStatement\("(INSERT OR REPLACE INTO patient_visits[^"]+)"', source)[1]

def commit(rows, abort=False):
    with db:
        db.execute("DELETE FROM patient_visits WHERE worker_id=1 AND position>=?", (len(rows),))
        for pos, row in enumerate(rows):
            db.execute(sql, (pos,row,pos,row))
        if abort:
            raise InterruptedError()

commit(["one","two","three"])
start = db.total_changes
commit(["one","updated","three"])
assert db.total_changes == start + 1
try:
    commit(["aborted"], True)
except InterruptedError:
    pass
assert [r[0] for r in db.execute("SELECT encrypted_visit FROM patient_visits ORDER BY position")] == ["one","updated","three"]
commit(["one","updated"])
assert db.execute("SELECT COUNT(*) FROM patient_visits").fetchone()[0] == 2
print("PASS SQLite incremental write, rollback, deletion")
