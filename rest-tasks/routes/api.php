<?php

use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::apiResource('tasks', TaskController::class)
    ->only(['index', 'store', 'show', 'destroy']);
Route::patch('/tasks/{task}', [TaskController::class, 'update'])
    ->name('tasks.update');
