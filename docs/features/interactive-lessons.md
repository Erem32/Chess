# Interactive lessons

Twenty-four lessons explain piece movement, special moves, king safety and basic tactics. Each includes a single-move exercise and feedback explaining the idea. The server distinguishes illegal moves from legal incorrect answers. Learners can retry or leave, and the marker setting applies. After two wrong tries in one attempt the target piece's legal squares light up (when coach tips are on); after a third a Show solution button appears. The lesson library has a Start here/Continue card for the first incomplete lesson, Basics/Special moves/Tactics topic chips with counts from `topic_group`, and "What you will learn" and Status columns. Lesson progress (completed and started lessons) is stored per user in the current browser.

The check-blocking lesson shows a bishop protected by a knight, including why capturing the bishop loses the attacking rook. The underpromotion lesson contrasts stalemate after promoting to a queen with a forced checkmate after promoting to a rook.

Lesson content and its format are in [practice data](../../backend/app/data/README.md). See `test_learning_content.py` and the `test:e2e:learning` browser check.
