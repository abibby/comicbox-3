package controllers

import (
	"gosalusa.com/request"
)

var Health = request.Handler(func(req *SeriesIndexRequest) (string, error) {
	return `{"status": "ready"}`, nil
})
