import type { FamilyMemberDTO } from '@balance/contracts'
import { Portrait } from '@/shared/ui/avatar'
import { Crown } from '@/shared/ui/pen-icons'

export function MemberRow({ member, isMe }: { member: FamilyMemberDTO; isMe: boolean }) {
  const owner = member.role === 'owner'

  return (
    <li className="family-member">
      <Portrait name={member.name} image={member.image} />
      <span className="member-name">
        {member.name || 'Без имени'}
        {isMe && <span> (вы)</span>}
      </span>
      <span className="member-role">
        {owner && <Crown />}
        {owner ? 'Владелец' : 'Участник'}
      </span>
    </li>
  )
}
