import { Card, CardBody } from '../../../../components/ui/Card.jsx'

function PresensiSummaryCards({ cards = [] }) {
  return (
    <div className="row g-3">
      {cards.map((card) => {
        return (
          <div key={card.key} className="col-6 col-md-4 col-xl-3 col-xxl-2">
            <Card className="border-0 shadow-sm h-100">
              <CardBody className="p-3">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-4 flex-shrink-0"
                    style={{
                      width: '52px',
                      height: '52px',
                      backgroundColor: card.accentBackground,
                      color: card.accentColor,
                    }}
                  >
                    <i className={`bi ${card.iconClassName} fs-5`}></i>
                  </div>
                  <div className="min-w-0">
                    <div className="text-muted text-uppercase small fw-semibold">{card.label}</div>
                    <div className="h4 mb-0 mt-1 fw-bold">{card.value}</div>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        )
      })}
    </div>
  )
}

export default PresensiSummaryCards
