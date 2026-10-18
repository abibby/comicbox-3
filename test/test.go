package test

import (
	"context"
	"testing"

	"abibby.com/comicbox/app/bootstrap"
	"abibby.com/comicbox/app/deps"
	"abibby.com/comicbox/config"
	"abibby.com/comicbox/database"
	"abibby.com/comicbox/database/migrations"
	"abibby.com/comicbox/models"
	"abibby.com/comicbox/server/auth"
	"github.com/golang-jwt/jwt/v4"
	"github.com/jmoiron/sqlx"
	"gosalusa.com/database/dbtest"
	"gosalusa.com/database/dialects/sqlite"
	"gosalusa.com/di"
)

var r = dbtest.NewRunner(func() (*sqlx.DB, error) {
	ctx := di.TestDependencyProviderContext()
	di.RegisterSingleton(ctx, func() *config.Config {
		return &config.Config{LibraryPath: "/library/"}
	})
	err := bootstrap.SetupDatabase(ctx)
	if err != nil {
		return nil, err
	}
	sqlite.UseSQLite()
	db, err := sqlx.Open(bootstrap.DriverName, ":memory:")
	if err != nil {
		return nil, err
	}
	err = migrations.Use().Up(ctx, db)
	if err != nil {
		_ = db.Close()
		return nil, err
	}
	database.SetTestDB(db)
	return db, nil
})

func Run(t *testing.T, name string, cb func(ctx context.Context, t *testing.T, tx *sqlx.Tx)) bool {
	return r.Run(t, name, func(t *testing.T, tx *sqlx.Tx) {
		ctx := context.Background()
		ctx = di.ContextWithDependencyProvider(ctx, deps.Provider)
		cb(ctx, t, tx)
	})
}

var RunBenchmark = r.RunBenchmark

func WithUser(ctx context.Context, user *models.User) context.Context {
	return auth.ContextWithClaims(ctx, &auth.Claims{
		RegisteredClaims: jwt.RegisteredClaims{
			Subject: user.ID.String(),
		},
	})
}
