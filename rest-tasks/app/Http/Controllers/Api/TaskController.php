<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'done' => ['sometimes', 'required', 'in:0,1'],
        ]);

        $query = Task::query();

        if (array_key_exists('done', $data)) {
            $query->where('done', (int) $data['done']);
        }

        return response()->json([
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
        ]);

        $task = Task::create([
            'title' => $data['title'],
            'done' => false,
        ]);

        return response()
            ->json(['data' => $task], 201)
            ->header('Location', route('tasks.show', $task));
    }

    public function show(Task $task)
    {
        return response()->json([
            'data' => $task,
        ]);
    }

    public function update(Request $request, Task $task)
    {
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:120'],
            'done' => ['sometimes', 'required', 'boolean'],
        ]);

        $task->update($data);

        return response()->json([
            'data' => $task->fresh(),
        ]);
    }

    public function destroy(Task $task)
    {
        $task->delete();

        return response()->noContent();
    }
}
