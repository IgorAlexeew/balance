import type { FamilyMemberDTO } from '@balance/contracts'
import { Portrait } from '@/shared/ui/avatar'
import { Crown } from '@/shared/ui/pen-icons'

export function MemberRow({ member, isMe }: { member: FamilyMemberDTO; isMe: boolean }) {
  const owner = member.role === 'owner'

  return (
    <li className="family-member">
      <span className="member-picture">
        <Portrait name={member.name} image={member.image} />
        {owner && <Crown />}
        {isMe && <span className="member-self">Вы</span>}
      </span>
      <span className="member-name">{member.name || 'Без имени'}</span>
      <span className="member-role">{owner ? 'Владелец' : 'Участник'}</span>
    </li>
  )
}
