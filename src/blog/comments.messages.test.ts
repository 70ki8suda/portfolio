import {describe,expect,it} from 'vitest';
import {commentMessages} from './comments.messages';
import {interactionMessages} from '../interactions/interactions.messages';
import {CommentError} from './commentAnnotations';
describe('comment messages',()=>{
 it('keeps coded errors identical to the Japanese error text',()=>{
  for(const code of Object.keys(commentMessages.ja.errors) as (keyof typeof commentMessages.ja.errors)[])
   expect(new CommentError(code).message).toBe(commentMessages.ja.errors[code]);
 });
 it('English pages explain where to comment',()=>{
  expect(commentMessages.en.enOnlyNote).not.toBe('');expect(commentMessages.en.enOnlyLink).not.toBe('');
  expect(interactionMessages.en.enEditorNote).not.toBe('');
 });
});
