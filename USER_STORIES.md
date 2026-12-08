# RepLog — User Stories (Phase 1)

Format: **As a** [user], **I want** [action] **so that** [benefit]. Each story lists its acceptance criteria and the `PLAN.md` step that delivers it.

## Account

**US-1 Register** (Step 3, 5)
As a new user, I want to create an account with my email and password so that my workouts are saved and private.
- Email must be unique; a taken email shows an error
- After registering, I'm logged in and taken to my dashboard

**US-2 Log in** (Step 3, 5)
As a returning user, I want to log in with my email and password so that I can see my workouts.
- Wrong email or password shows "Invalid email or password"
- If I refresh the page, I stay logged in

**US-3 Log out** (Step 3, 5)
As a user, I want to log out so that nobody else can use my account on this device.
- After logging out, I'm sent to the login page and can't open my workouts

**US-4 Update my account** (Step 3, 10)
As a user, I want to change my email, password, and preferred unit (kg or lb) so that my account stays up to date.
- A new password works the next time I log in
- Changing the unit changes how weights and totals are shown

## Workouts

**US-5 Log a workout** (Step 4, 5)
As a user, I want to create a workout with a name and a date so that I can record today's training.
- The date defaults to today
- The name is required (e.g., "Push", "Legs", "Travel – Upper body")

**US-6 Add sets** (Step 4, 10)
As a user, I want to add sets to a workout with the exercise, reps, weight, and unit so that I know exactly what I lifted.
- Reps must be at least 1; weight can be 0 for bodyweight exercises
- "+ Add set" copies the previous set's reps and weight
- I can mark each set as completed

**US-7 Edit and delete** (Step 4, 5, 10)
As a user, I want to edit or delete a workout or a set so that I can fix mistakes.
- Deleting asks me to confirm first
- Deleting a workout also deletes its sets

**US-8 See my history** (Step 4, 7, 10)
As a user, I want to see all my workouts by date, newest first, so that I can review my training.
- I can filter by date
- I only ever see my own workouts

**US-9 Total weight lifted** (Step 4, 7)
As a user, I want to see the total weight I lifted in each workout so that I can tell if I'm getting stronger.
- Total = reps × weight of the completed sets, shown in my preferred unit

**US-10 Repeat a workout** (Step 7, 10)
As a user, I want to repeat a past workout with one click so that I don't have to rebuild the same session every week.
- The copy is dated today, with the same exercises, reps, and weights, and the sets unchecked
- The original workout doesn't change

**US-11 My workouts** (Step 7, 10)
As a user, I want to see each of my workout names once, with the last date I did it and a Repeat button, so that I can quickly start my usual sessions.

## Exercises

**US-12 Browse exercises** (Step 8, 10)
As a user, I want to search and filter a library of exercises by category, muscle, or equipment so that I can find what to add to my workout.

**US-13 Watch proper form** (Step 8, 10)
As a user, I want to watch a short video showing how to do an exercise so that I do it safely.
- If no video is found, I see "No video found for this exercise"

## Dashboard

**US-14 See my progress** (Step 9, 10)
As a user, I want a dashboard with my workouts and weight lifted this week, my recent workouts, and my personal records so that I can see my progress at a glance.
- A new user with no workouts sees a friendly "Log your first workout" message

## Any device

**US-15 Use it on my phone** (Step 10)
As a user, I want the app to work on my phone so that I can log sets between exercises at the gym.
