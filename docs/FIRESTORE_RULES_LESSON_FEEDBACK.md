# Firestore rule for lesson ratings

The app writes lesson ratings to the `lessonFeedback` collection (no uid or email).
The production Firestore rules are not in this repository, so add this block in the
Firebase console (Firestore → Rules) inside `match /databases/{database}/documents`:

```
match /lessonFeedback/{id} {
  allow create: if request.auth != null
    && request.resource.data.keys().hasOnly(['lessonId','unitId','lessonTitle','lessonTitleAr','rating','comment','locale','platform','appVersion','buildNumber','submittedAt','createdAt'])
    && request.resource.data.rating is int
    && request.resource.data.rating >= 0 && request.resource.data.rating <= 5
    && request.resource.data.comment is string
    && request.resource.data.comment.size() <= 1000
    && request.resource.data.createdAt == request.time;
  allow read, update, delete: if false;
}
```

Until the rule is published, ratings stay queued on the student's device and are
retried at sign-in and on the next rating. Read them in the Firebase console under
`lessonFeedback`, sorted by `createdAt`.
