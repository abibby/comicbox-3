package bootstrap_test

import (
	"context"
	"database/sql"
	"testing"

	"abibby.com/comicbox/app/bootstrap"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSetupDatabaseRepeated(t *testing.T) {
	ctx := context.Background()
	require.NoError(t, bootstrap.SetupDatabase(ctx))
	require.NoError(t, bootstrap.SetupDatabase(ctx))

	db, err := sql.Open(bootstrap.DriverName, ":memory:")
	require.NoError(t, err)
	t.Cleanup(func() { _ = db.Close() })

	var slug, dir string
	err = db.QueryRowContext(ctx, `SELECT slug('Test Series'), dir('series/book.cbz')`).Scan(&slug, &dir)
	require.NoError(t, err)
	assert.Equal(t, "test-series", slug)
	assert.Equal(t, "series", dir)
}
