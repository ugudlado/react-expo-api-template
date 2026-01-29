/**
 * Zustand Selectors for TodoStore
 *
 * Granular selectors enable proper reactivity by subscribing to
 * specific state slices rather than the entire store.
 *
 * Usage:
 *   const todos = useTodoStore(selectTodos);
 *   const isLoading = useTodoStore(selectIsLoading);
 */

import type { TodoState } from './todoStore';
import type { TodoResponse } from '@todos/schema';

// State selectors
export const selectTodos = (state: TodoState) => state.todos;
export const selectIsLoading = (state: TodoState) => state.isLoading;
export const selectError = (state: TodoState) => state.error;

// Action selectors
export const selectFetchTodos = (state: TodoState) => state.fetchTodos;
export const selectAddTodo = (state: TodoState) => state.addTodo;
export const selectUpdateTodo = (state: TodoState) => state.updateTodo;
export const selectToggleTodo = (state: TodoState) => state.toggleTodo;
export const selectDeleteTodo = (state: TodoState) => state.deleteTodo;
export const selectClearError = (state: TodoState) => state.clearError;

// Parameterized selectors
export const selectTodoById =
  (id: string | undefined) =>
  (state: TodoState): TodoResponse | undefined => {
    if (!id) return undefined;
    return state.todos.find((t) => t.id === id);
  };
