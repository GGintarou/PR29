<?php

namespace Tests\Feature;

use App\Models\Task;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TaskApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_crud_and_filtering_contract(): void
    {
        // 1. POST /api/tasks -> 201 + Location
        $createResponse = $this->postJson('/api/tasks', [
            'title' => 'Проверить REST API',
        ]);

        $createResponse
            ->assertCreated()
            ->assertHeader('Location')
            ->assertJsonPath('data.title', 'Проверить REST API')
            ->assertJsonPath('data.done', false);

        $id = $createResponse->json('data.id');
        $this->assertIsInt($id);

        // 2. GET /api/tasks and GET /api/tasks/{id} -> 200
        $this->getJson('/api/tasks')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/tasks/{$id}")
            ->assertOk()
            ->assertJsonPath('data.id', $id);

        // 3. PATCH /api/tasks/{id} partial update -> 200
        $this->patchJson("/api/tasks/{$id}", ['done' => true])
            ->assertOk()
            ->assertJsonPath('data.done', true)
            ->assertJsonPath('data.title', 'Проверить REST API');

        // 4. Server filtering ?done=0, ?done=1, ?done=2 (422)
        Task::create(['title' => 'Активная задача', 'done' => false]);

        $this->getJson('/api/tasks?done=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.done', false);

        $this->getJson('/api/tasks?done=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.done', true);

        $this->getJson('/api/tasks?done=2')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['done']);

        // 5. Validation on empty title -> 422
        $this->postJson('/api/tasks', ['title' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);

        // 6. DELETE /api/tasks/{id} -> 204 empty body, then GET -> 404
        $deleteResponse = $this->deleteJson("/api/tasks/{$id}");
        $deleteResponse->assertNoContent();
        $this->assertSame('', $deleteResponse->getContent());

        $this->getJson("/api/tasks/{$id}")
            ->assertNotFound();
    }
}
