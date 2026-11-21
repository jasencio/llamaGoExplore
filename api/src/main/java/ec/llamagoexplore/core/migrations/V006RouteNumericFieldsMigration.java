package ec.llamagoexplore.core.migrations;

import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
public class V006RouteNumericFieldsMigration implements MongoMigration {

    private static final Pattern NUMBER = Pattern.compile("\\d+(?:[.,]\\d+)?");

    private final MongoTemplate mongoTemplate;

    @Override
    public String version() {
        return "V006";
    }

    @Override
    public String description() {
        return "Store route distance and minutes as plain numbers, without units";
    }

    @Override
    public void apply() {
        // The app adds the "km" and "min" labels, so values like "12 km" would show the unit twice
        for (Document route : mongoTemplate.findAll(Document.class, "routes")) {
            Update update = new Update();
            boolean changed = normalize(route, "distance", update);
            changed |= normalize(route, "minutes", update);
            if (changed) {
                mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(route.get("_id"))), update, "routes");
            }
        }
    }

    private boolean normalize(Document route, String field, Update update) {
        if (!(route.get(field) instanceof String value)) {
            return false;
        }
        Matcher matcher = NUMBER.matcher(value);
        if (!matcher.find()) {
            return false;
        }
        String number = matcher.group().replace(",", ".");
        if (number.equals(value)) {
            return false;
        }
        update.set(field, number);
        return true;
    }
}
