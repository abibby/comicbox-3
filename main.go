package main

import (
	"context"
	"os"

	"abibby.com/comicbox/app"
	"abibby.com/comicbox/app/deps"
	"gosalusa.com/clog"
	"gosalusa.com/di"
)

func main() {
	ctx := di.ContextWithDependencyProvider(
		context.Background(),
		deps.Provider,
	)

	err := app.Kernel.Bootstrap(ctx)
	if err != nil {
		clog.Use(ctx).Error("error bootstrapping", "error", err)
		os.Exit(1)
	}

	err = app.Kernel.Run(ctx)
	if err != nil {
		clog.Use(ctx).Error("error running", "error", err)
		os.Exit(1)
	}
}
