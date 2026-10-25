import { useEffect, useMemo, useState } from 'react'
import Badge, { REQUEST_STATUS_LABEL, REQUEST_STATUS_VARIANT } from '../../components/Badge'
import Avatar from '../../components/Avatar'
import Button from '../../components/Button'
import Input from '../../components/Input'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import Skeleton from '../../components/Skeleton'
import { Table, TBody, TH, THead, TR, TD } from '../../components/Table'
import { Eye, History, Search, Users } from '../../components/icons'
import * as authService from '../../services/authService'
import * as requestService from '../../services/requestService'
import { formatDate } from '../../utils/format'
import { itemsSummary } from './AdminRequests'

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState(null)
  const [requests, setRequests] = useState([])
  const [search, setSearch] = useState('')
  const [viewing, setViewing] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all([authService.getTeachers(), requestService.getRequests()])
      .then(([teacherList, allRequests]) => {
        if (active) {
          setTeachers(teacherList)
          setRequests(allRequests)
        }
      })
      .catch(() => {
        if (active) setTeachers([])
      })
    return () => {
      active = false
    }
  }, [])

  const rows = useMemo(() => {
    if (!teachers) return []
    const query = search.trim().toLowerCase()
    return teachers
      .filter((teacher) =>
        query
          ? [teacher.fullName, teacher.email, teacher.department, teacher.employeeId]
              .join(' ')
              .toLowerCase()
              .includes(query)
          : true
      )
      .map((teacher) => {
        const mine = requests.filter((r) => r.teacherId === teacher.id)
        return {
          teacher,
          total: mine.length,
          pending: mine.filter((r) => r.status === 'pending').length,
          released: mine.filter((r) => r.status === 'released').length,
          history: mine,
        }
      })
  }, [teachers, requests, search])

  if (teachers === null) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrator"
        title="Teachers"
        description="Registered teacher accounts and their request activity."
      />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <Input
          type="search"
          placeholder="Search by name, email, department…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <p className="mt-3 text-xs text-ink-3">
          Showing {rows.length} of {teachers.length} registered teachers
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={search ? Search : Users}
          title={search ? 'No matching teachers' : 'No teachers registered yet'}
          description={
            search ? 'Try a different search term.' : 'Teachers who sign up will be listed here.'
          }
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Teacher</TH>
              <TH>Department</TH>
              <TH>Employee ID</TH>
              <TH>Member Since</TH>
              <TH>Requests</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {rows.map(({ teacher, total, pending, released, history }) => (
              <TR key={teacher.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    <Avatar src={teacher.avatar} name={teacher.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{teacher.fullName}</p>
                      <p className="text-xs text-ink-3">{teacher.email}</p>
                    </div>
                  </div>
                </TD>
                <TD>
                  <Badge variant="gray">{teacher.department}</Badge>
                </TD>
                <TD className="whitespace-nowrap font-mono text-xs">{teacher.employeeId}</TD>
                <TD className="whitespace-nowrap">{formatDate(teacher.createdAt)}</TD>
                <TD>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="primary">{total} total</Badge>
                    {pending > 0 && <Badge variant="warning">{pending} pending</Badge>}
                    {released > 0 && <Badge variant="success">{released} released</Badge>}
                  </div>
                </TD>
                <TD>
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Eye}
                      onClick={() => setViewing({ teacher, history })}
                    >
                      Request History
                    </Button>
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.teacher.fullName} — Request History` : ''}
        description={viewing ? `${viewing.history.length} request(s) submitted` : ''}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setViewing(null)}>
            Close
          </Button>
        }
      >
        {viewing && viewing.history.length === 0 ? (
          <EmptyState icon={History} title="No requests yet" description="This teacher has not submitted any supply requests." />
        ) : (
          viewing && (
            <Table className="shadow-none">
              <THead>
                <TR>
                  <TH>Request ID</TH>
                  <TH>Items</TH>
                  <TH>Requested</TH>
                  <TH>Needed</TH>
                  <TH>Status</TH>
                </TR>
              </THead>
              <TBody>
                {viewing.history.map((request) => (
                  <TR key={request.id}>
                    <TD className="font-semibold text-brand-strong">{request.id}</TD>
                    <TD className="max-w-[220px] truncate">{itemsSummary(request)}</TD>
                    <TD className="whitespace-nowrap">{formatDate(request.createdAt)}</TD>
                    <TD className="whitespace-nowrap">{formatDate(request.dateNeeded)}</TD>
                    <TD>
                      <Badge variant={REQUEST_STATUS_VARIANT[request.status]}>
                        {REQUEST_STATUS_LABEL[request.status]}
                      </Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )
        )}
      </Modal>
    </div>
  )
}
