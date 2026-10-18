package bootstrap

import (
	"context"
	"database/sql"
	"path"
	"sync"

	"abibby.com/comicbox/models"
	"github.com/mattn/go-sqlite3"
	"gosalusa.com/database/dialects"
	"gosalusa.com/database/dialects/sqlite"
)

const DriverName = "sqlite3_custom"

var registerDatabaseDriver = sync.OnceFunc(func() {
	dialects.Register(DriverName, sqlite.New)
	sql.Register(DriverName, &sqlite3.SQLiteDriver{
		ConnectHook: func(conn *sqlite3.SQLiteConn) error {
			if err := conn.RegisterFunc("slug", models.Slug, true); err != nil {
				return err
			}
			if err := conn.RegisterFunc("dir", path.Dir, true); err != nil {
				return err
			}
			return nil
		},
	})
})

func SetupDatabase(ctx context.Context) error {
	registerDatabaseDriver()
	return nil
}
