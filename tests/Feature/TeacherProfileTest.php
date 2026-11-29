<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TeacherProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_resume_and_change_their_profile(): void
    {
        $teacher = User::factory()->create();
        $this->actingAs($teacher)->put('/mon-parcours', [
            'experience' => 'pratique', 'years' => 3, 'objective' => 'feedback',
        ])->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')->where('profile.years', 3)->where('profile.objective', 'feedback'));
        $this->put('/mon-parcours', ['experience' => 'debut', 'years' => 3])->assertRedirect();
        $this->assertDatabaseHas('teacher_profiles', ['user_id' => $teacher->id, 'years' => null]);
    }

    public function test_profile_is_scoped_to_signed_in_teacher(): void
    {
        $other = User::factory()->create();
        $this->actingAs(User::factory()->create())->put('/mon-parcours', [
            'user_id' => $other->id, 'experience' => 'debut',
        ])->assertRedirect();
        $this->actingAs($other)->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('profile', null));
    }

    public function test_years_required_for_practicing_teacher(): void
    {
        $this->actingAs(User::factory()->create())->put('/mon-parcours', ['experience' => 'pratique'])
            ->assertSessionHasErrors('years');
    }

    public function test_unverified_user_cannot_save(): void
    {
        $this->actingAs(User::factory()->unverified()->create())->put('/mon-parcours', ['experience' => 'debut'])
            ->assertRedirect(route('verification.notice'));
        $this->assertDatabaseCount('teacher_profiles', 0);
    }
}
