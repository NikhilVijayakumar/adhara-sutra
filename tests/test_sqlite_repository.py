import tempfile
import unittest
from pathlib import Path
from uuid import uuid4

from examples.sqlite_repository import create_app
from nikhi.adhara_sutra import ApplicationTestClient, ConnectorError, SQLiteDatabase


class SQLiteRepositoryTests(unittest.IsolatedAsyncioTestCase):
    async def test_repository_uses_managed_connection_and_persists(self):
        with tempfile.TemporaryDirectory() as directory:
            path = str(Path(directory) / "items.sqlite")
            app = create_app("repository_" + uuid4().hex, path)
            async with ApplicationTestClient(app) as client:
                await client.call("items.add", {"name": "one"})
                self.assertEqual(await client.call("items.list"), {"items": ["one"]})
                repository = app.context.get_service("items")
                with self.assertRaises(ConnectorError):
                    repository.add("one")
                self.assertEqual(repository.list_names(), ["one"])
            with self.assertRaises(ConnectorError):
                repository.list_names()
            reopened = create_app("repository_" + uuid4().hex, path)
            async with ApplicationTestClient(reopened) as client:
                self.assertEqual(await client.call("items.list"), {"items": ["one"]})


class ReadOnlySQLiteTests(unittest.TestCase):
    def test_reads_existing_file_and_rejects_writes(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "snapshot #1.sqlite"
            with SQLiteDatabase(path) as database:
                database.execute("CREATE TABLE items (name TEXT)")
                database.execute("INSERT INTO items VALUES (?)", ("old",))
            before = path.read_bytes()
            with SQLiteDatabase(path, read_only=True) as database:
                self.assertTrue(database.health())
                self.assertEqual(database.query("SELECT name FROM items"), [{"name": "old"}])
                with self.assertRaises(ConnectorError):
                    database.execute("INSERT INTO items VALUES (?)", ("new",))
                with self.assertRaises(ConnectorError):
                    database.migrate([(1, lambda db: db.execute("CREATE TABLE extra (id INTEGER)"))])
            self.assertEqual(path.read_bytes(), before)

    def test_missing_file_is_not_created(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "missing.sqlite"
            with self.assertRaises(ConnectorError), SQLiteDatabase(path, read_only=True):
                self.fail("missing database opened in read-only mode")
            self.assertFalse(path.exists())
