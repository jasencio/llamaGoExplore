package ec.llamagoexplore.core.mappers;

import ec.llamagoexplore.core.models.User;
import ec.llamagoexplore.core.payload.dto.UserDto;
import ec.llamagoexplore.core.payload.response.LoginResponse;
import org.mapstruct.Mapper;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface UserMapper {

    UserMapper INSTANCE = Mappers.getMapper( UserMapper.class );

    UserDto toUserDto(User user);

    LoginResponse toLoginResponse(User user);
}
