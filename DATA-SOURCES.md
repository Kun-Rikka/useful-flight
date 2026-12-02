# 数据、许可与项目参考

| 来源 | 在航路集中的用途 |
| --- | --- |
| [OurAirports GitHub 数据](https://github.com/davidmegginson/ourairports-data) | 从 airports.csv 提取亚洲有定期客运的 1,233 个机场 IATA 代码及坐标，在本地计算机场间直线距离。按经纬度字段重排并四舍五入至小数点后五位。OurAirports 将原始数据置于公共领域。[作者说明](https://ourairports.com/data/) |
| [中国铁路 GTFS](https://github.com/wensimehrp/chinese-railway-gtfs) | 使用 coordinates.csv 的 129 个相关车站坐标。按地名筛选、调换经纬度顺序并保留五位小数。原文件 Git blob 为 `d04f74d3160a614b7e4ab40e86ef84eb3eb4e7a3`。整理者 wensimehrp 及项目贡献者，所选车站数据依项目标注采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。坐标来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，原始数据库适用 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)。车站坐标以可提取形式保存在 airports-data.js 的 StationGeo 中。 |
| [OpenTripPlanner](https://github.com/opentripplanner/OpenTripPlanner/blob/dev-2.x/doc/user/RouterConfiguration.md) | 查阅按交通方式设置偏好、乘车前预留和换乘代价的设计。本项目自行实现面向票价比较的组合与计分。 |
| [Fare-Desk](https://github.com/dotkoms/Fare-Desk) | 从该项目发现 Kiwi.com 的官方公共 MCP 接口。航路集通过本地 Node 服务直接调用 Kiwi.com，独立处理报价及出行人数。 |
| [Kiwi.com 官方发布说明](https://media.kiwi.com/company-news/kiwi-com-releases-mcp-server-prototype/) | 无需个人密钥的实际航班报价及订票跳转。服务可因网络或供应商限制暂时不可用。 |
| [携程火车票](https://trains.ctrip.com/) 和 [铁路 12306](https://www.12306.cn/) | 按日期查找面对消费者的车次及席别报价，与航班组合；最终价格和余票可在 12306 复核。车站之间的线路里程、机场交通费用和时间不保证由车票来源提供。 |
| [SerpApi Google Flights](https://serpapi.com/google-flights-api) | 用户可选的数据来源。查询使用自己的 API 密钥。 |
| [Node.js](https://nodejs.org/dist/v24.23.0/) | 便携发行包采用官方 Windows x64 二进制，完整许可证位于 runtime/LICENSE.txt。 |

直线估算只用于比较计划行程的空间效率。各供应商搜索结果有限，未使用携程完整库存进行逐条对标。

海运信息核验入口包括[仁川港国际客轮](https://www.icpa.or.kr/icferry/meng/content/view.do?contentKey=149&menuKey=868)、[威东航运](https://www.weidong.com/)和[中日轮渡客票系统](https://jzh.chinjif.com/tickets/ticketing/search)。班期、是否载客、港务费和登船手续以运营商确认为准。[铁路 12306 常规预售期说明](https://help.12306.cn/cms/answer/h5/001531826595438842083440b580b2e0)
