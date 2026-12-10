// Bonus TP7 : commentaire laissé sur un projet.
export interface CommentInput {
  author: string;
  email: string;
  content: string;
}

export interface ProjectComment extends CommentInput {
  id: number;
  createdAt: string;
}
